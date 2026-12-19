using Application.Common;
using Application.DTOs.System;
using Application.Interfaces;
using Application.Security;
using Domain.Enums;
using HRPayroll.API.Attributes;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Route("api/system")]
    public class SystemController : ControllerBase
    {
        private readonly HRPayrollDbContext _db;
        private readonly IFileStorageService _storage;
        private readonly ISampleDataSeeder _seeder;
        private readonly IWebHostEnvironment _env;

        public SystemController(
            HRPayrollDbContext db,
            IFileStorageService storage,
            ISampleDataSeeder seeder,
            IWebHostEnvironment env)
        {
            _db = db;
            _storage = storage;
            _seeder = seeder;
            _env = env;
        }

        [AllowAnonymous]
        [HttpGet("health")]
        public async Task<IActionResult> Health(CancellationToken ct)
        {
            var canConnect = await _db.Database.CanConnectAsync(ct);
            var storageWritable = _storage.VerifyWritable();
            var version = typeof(SystemController).Assembly.GetName().Version?.ToString() ?? "1.0.0.0";
            var now = DateTime.UtcNow;

            if (!canConnect)
            {
                var unhealth = new
                {
                    status = "Unhealthy",
                    database = false,
                    storageWritable,
                    lastFinalPayroll = (string?)null,
                    pendingNotifications = 0,
                    version,
                    timestampUtc = now,
                    serverTimeUtc = now
                };
                return StatusCode(StatusCodes.Status503ServiceUnavailable,
                    new ApiResponse<object>
                    {
                        Success = false,
                        Message = "Database connection failed.",
                        Data = unhealth
                    });
            }

            var lastRun = await _db.PayrollRuns
                .AsNoTracking()
                .Where(r => r.Status == PayrollRunStatus.Final)
                .OrderByDescending(r => r.Year)
                .ThenByDescending(r => r.Month)
                .Select(r => new { r.Year, r.Month })
                .FirstOrDefaultAsync(ct);

            var pendingNotifs = await _db.Notifications
                .AsNoTracking()
                .CountAsync(n => !n.IsRead, ct);

            var status = storageWritable ? "Healthy" : "Degraded";
            var payload = new
            {
                status,
                database = true,
                storageWritable,
                lastFinalPayroll = lastRun is null ? null : $"{lastRun.Year}-{lastRun.Month:00}",
                pendingNotifications = pendingNotifs,
                version,
                timestampUtc = now,
                serverTimeUtc = now
            };

            return Ok(ApiResponse<object>.Ok(payload));
        }

        [Authorize]
        [RequirePermission(Permissions.SettingsManage)]
        [HttpPost("seed-sample-data")]
        public async Task<IActionResult> SeedSampleData(CancellationToken ct)
        {
            if (!_env.IsDevelopment())
                return NotFound(ApiResponse.Fail("Sample data seeding is only enabled in Development environment."));

            var result = await _seeder.SeedAsync(ct);
            return Ok(ApiResponse<SampleSeedResultDto>.Ok(result, "Sample demo dataset seeded successfully."));
        }
    }
}
