using Application.DTOs.MasterData;
using Application.Interfaces;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class SystemDefaultService : ISystemDefaultService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;
        private readonly ICurrentUserService _currentUser;

        public SystemDefaultService(HRPayrollDbContext db, ISettingsService settings, ICurrentUserService currentUser)
        {
            _db = db;
            _settings = settings;
            _currentUser = currentUser;
        }

        public async Task<List<SystemDefaultDto>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.SystemDefaults.AsNoTracking()
                .OrderBy(s => s.Key)
                .Select(s => new SystemDefaultDto
                {
                    Key = s.Key,
                    Value = s.Value
                })
                .ToListAsync(ct);
        }

        public async Task<List<SystemDefaultDto>> BulkUpsertAsync(BulkUpdateSystemDefaultsDto dto, CancellationToken ct = default)
        {
            var now = DateTime.UtcNow;
            var actor = string.IsNullOrWhiteSpace(_currentUser.UserId) ? "system" : _currentUser.UserId;

            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            foreach (var item in dto.Items)
            {
                var key = item.Key.Trim();
                var val = item.Value ?? string.Empty;

                await _db.Database.ExecuteSqlInterpolatedAsync($@"
                    MERGE INTO SystemDefaults AS target
                    USING (SELECT {key} AS [Key], {val} AS [Value]) AS source
                    ON target.[Key] = source.[Key]
                    WHEN MATCHED THEN
                        UPDATE SET [Value] = source.[Value], UpdatedAt = {now}, UpdatedBy = {actor}
                    WHEN NOT MATCHED THEN
                        INSERT ([Key], [Value], CreatedAt, UpdatedAt, CreatedBy, UpdatedBy)
                        VALUES (source.[Key], source.[Value], {now}, {now}, {actor}, {actor});", ct);
            }

            await tx.CommitAsync(ct);
            _settings.Invalidate();

            return await GetAllAsync(ct);
        }
    }
}
