using Application.Common;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Persistence
{
    public static class QueryableExtensions
    {
        public static async Task<PagedResult<T>> ToPagedResultAsync<T>(
            this IQueryable<T> query,
            int page,
            int pageSize,
            CancellationToken ct = default)
        {
            var safePage = page < 1 ? 1 : page;
            var safeSize = pageSize < 1 ? 20 : (pageSize > 100 ? 100 : pageSize);

            var totalCount = await query.CountAsync(ct);
            var items = await query
                .Skip((safePage - 1) * safeSize)
                .Take(safeSize)
                .ToListAsync(ct);

            return PagedResult<T>.Create(items, totalCount, safePage, safeSize);
        }
    }
}
