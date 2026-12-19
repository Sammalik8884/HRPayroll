using Application.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Infrastructure.Services.Employees
{
    public class SequentialCodeGenerator : IEmployeeCodeGenerator
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;

        public SequentialCodeGenerator(HRPayrollDbContext db, ISettingsService settings)
        {
            _db = db;
            _settings = settings;
        }

        public async Task<string> GenerateAsync(CancellationToken ct = default)
        {
            var prefix = (await _settings.GetAsync("Employee.CodePrefix", ct))?.Trim();
            if (string.IsNullOrEmpty(prefix)) prefix = "EMP";

            for (var attempt = 0; attempt < 5; attempt++)
            {
                var seq = await NextSeqAsync(_db, ct);
                var code = $"{prefix}-{seq:D4}";
                var exists = await _db.Employees.IgnoreQueryFilters()
                    .AnyAsync(e => e.EmployeeCode == code, ct);
                if (!exists) return code;
            }

            return $"{prefix}-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}";
        }

        internal static async Task<int> NextSeqAsync(HRPayrollDbContext db, CancellationToken ct)
        {
            var conn = db.Database.GetDbConnection();
            if (conn.State != System.Data.ConnectionState.Open)
                await conn.OpenAsync(ct);

            await using var cmd = conn.CreateCommand();
            cmd.CommandText = "SELECT NEXT VALUE FOR dbo.EmployeeCodeSeq";
            if (db.Database.CurrentTransaction != null)
                cmd.Transaction = db.Database.CurrentTransaction.GetDbTransaction();

            var val = await cmd.ExecuteScalarAsync(ct);
            return Convert.ToInt32(val);
        }
    }

    public class YearlySequentialCodeGenerator : IEmployeeCodeGenerator
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;

        public YearlySequentialCodeGenerator(HRPayrollDbContext db, ISettingsService settings)
        {
            _db = db;
            _settings = settings;
        }

        public async Task<string> GenerateAsync(CancellationToken ct = default)
        {
            var prefix = (await _settings.GetAsync("Employee.CodePrefix", ct))?.Trim();
            if (string.IsNullOrEmpty(prefix)) prefix = "EMP";
            var year = DateTime.UtcNow.Year;

            for (var attempt = 0; attempt < 5; attempt++)
            {
                var seq = await SequentialCodeGenerator.NextSeqAsync(_db, ct);
                var code = $"{prefix}-{year}-{seq:D4}";
                var exists = await _db.Employees.IgnoreQueryFilters()
                    .AnyAsync(e => e.EmployeeCode == code, ct);
                if (!exists) return code;
            }

            return $"{prefix}-{year}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
        }
    }

    public class EmployeeCodeGeneratorSelector : IEmployeeCodeGenerator
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;

        public EmployeeCodeGeneratorSelector(HRPayrollDbContext db, ISettingsService settings)
        {
            _db = db;
            _settings = settings;
        }

        public async Task<string> GenerateAsync(CancellationToken ct = default)
        {
            var format = (await _settings.GetAsync("Employee.CodeFormat", ct))?.Trim();
            IEmployeeCodeGenerator strategy = string.Equals(format, "YearlySequential", StringComparison.OrdinalIgnoreCase)
                ? new YearlySequentialCodeGenerator(_db, _settings)
                : new SequentialCodeGenerator(_db, _settings);

            return await strategy.GenerateAsync(ct);
        }
    }
}
