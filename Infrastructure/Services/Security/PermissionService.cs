using Application.Interfaces;
using Application.Security;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Infrastructure.Services.Security
{
    public class PermissionService : IPermissionService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IMemoryCache _cache;
        private static int _version;

        public PermissionService(HRPayrollDbContext db, IMemoryCache cache)
        {
            _db = db;
            _cache = cache;
        }

        private static string CacheKey(int userId) =>
            $"perm:v{Volatile.Read(ref _version)}:{userId}";

        public async Task<HashSet<string>> GetPermissionsAsync(int userId, CancellationToken ct = default)
        {
            var key = CacheKey(userId);
            if (_cache.TryGetValue(key, out HashSet<string>? cached) && cached != null)
                return cached;

            var codes = await (
                from ur in _db.UserRoles.AsNoTracking()
                join r in _db.Roles.AsNoTracking() on ur.RoleId equals r.Id
                join rp in _db.RolePermissions.AsNoTracking() on r.Id equals rp.RoleId
                where ur.UserId == userId && r.IsActive
                select rp.PermissionCode
            ).Distinct().ToListAsync(ct);

            var set = new HashSet<string>(codes, StringComparer.OrdinalIgnoreCase);
            _cache.Set(key, set, TimeSpan.FromMinutes(10));
            return set;
        }

        public async Task<bool> HasPermissionAsync(int userId, string permission, CancellationToken ct = default)
        {
            var perms = await GetPermissionsAsync(userId, ct);
            return perms.Contains(Permissions.Wildcard) || perms.Contains(permission);
        }

        public async Task<List<string>> GetRolesAsync(int userId, CancellationToken ct = default)
        {
            return await (
                from ur in _db.UserRoles.AsNoTracking()
                join r in _db.Roles.AsNoTracking() on ur.RoleId equals r.Id
                where ur.UserId == userId && r.IsActive
                orderby r.Name
                select r.Name
            ).Distinct().ToListAsync(ct);
        }

        public void Invalidate(int userId)
        {
            _cache.Remove(CacheKey(userId));
        }

        public void InvalidateAll()
        {
            Interlocked.Increment(ref _version);
        }
    }
}
