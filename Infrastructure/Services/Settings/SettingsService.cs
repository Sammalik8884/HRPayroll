using System.Globalization;
using Application.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Infrastructure.Services.Settings
{
    public class SettingsService : ISettingsService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IMemoryCache _cache;
        private const string CacheKey = "system_defaults:all";

        public SettingsService(HRPayrollDbContext db, IMemoryCache cache)
        {
            _db = db;
            _cache = cache;
        }

        public async Task<Dictionary<string, string>> GetAllAsync(CancellationToken ct = default)
        {
            if (_cache.TryGetValue(CacheKey, out Dictionary<string, string>? cached) && cached != null)
                return cached;

            var items = await _db.SystemDefaults.AsNoTracking().ToListAsync(ct);
            var dict = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            foreach (var item in items)
            {
                dict[item.Key] = item.Value;
            }
            _cache.Set(CacheKey, dict, TimeSpan.FromHours(1));
            return dict;
        }

        public async Task<string?> GetAsync(string key, CancellationToken ct = default)
        {
            var dict = await GetAllAsync(ct);
            return dict.TryGetValue(key, out var val) ? val : null;
        }

        public async Task<decimal> GetDecimalAsync(string key, decimal defaultValue, CancellationToken ct = default)
        {
            var raw = await GetAsync(key, ct);
            return decimal.TryParse(raw, NumberStyles.Any, CultureInfo.InvariantCulture, out var v) ? v : defaultValue;
        }

        public async Task<int> GetIntAsync(string key, int defaultValue, CancellationToken ct = default)
        {
            var raw = await GetAsync(key, ct);
            return int.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var v) ? v : defaultValue;
        }

        public async Task<bool> GetBoolAsync(string key, bool defaultValue, CancellationToken ct = default)
        {
            var raw = await GetAsync(key, ct);
            return bool.TryParse(raw, out var v) ? v : defaultValue;
        }

        public void Invalidate()
        {
            _cache.Remove(CacheKey);
        }
    }
}
