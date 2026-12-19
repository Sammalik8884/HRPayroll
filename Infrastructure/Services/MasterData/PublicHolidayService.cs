using Application.Common;
using Application.DTOs.MasterData;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class PublicHolidayService : IPublicHolidayService
    {
        private readonly HRPayrollDbContext _db;

        public PublicHolidayService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<PublicHolidayDto>> GetPagedAsync(PublicHolidayQuery query, CancellationToken ct = default)
        {
            var q = _db.PublicHolidays.AsNoTracking();

            if (query.Year.HasValue)
                q = q.Where(h => h.IsRecurringYearly || h.Date.Year == query.Year.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim();
                q = q.Where(h => h.Name.Contains(s));
            }

            q = query.SortDesc
                ? q.OrderByDescending(h => h.Date)
                : q.OrderBy(h => h.Date);

            return await q.Select(h => new PublicHolidayDto
            {
                Id = h.Id,
                Name = h.Name,
                Date = h.Date,
                IsRecurringYearly = h.IsRecurringYearly
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<PublicHolidayDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.PublicHolidays.AsNoTracking()
                .Where(h => h.Id == id)
                .Select(h => new PublicHolidayDto
                {
                    Id = h.Id,
                    Name = h.Name,
                    Date = h.Date,
                    IsRecurringYearly = h.IsRecurringYearly
                })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("PublicHoliday", id);
        }

        public async Task<PublicHolidayDto> CreateAsync(CreatePublicHolidayDto dto, CancellationToken ct = default)
        {
            var entity = new PublicHoliday
            {
                Name = dto.Name.Trim(),
                Date = dto.Date.Date,
                IsRecurringYearly = dto.IsRecurringYearly
            };

            await _db.PublicHolidays.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<PublicHolidayDto> UpdateAsync(int id, UpdatePublicHolidayDto dto, CancellationToken ct = default)
        {
            var entity = await _db.PublicHolidays.FirstOrDefaultAsync(h => h.Id == id, ct)
                ?? throw new NotFoundException("PublicHoliday", id);

            entity.Name = dto.Name.Trim();
            entity.Date = dto.Date.Date;
            entity.IsRecurringYearly = dto.IsRecurringYearly;

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.PublicHolidays.FirstOrDefaultAsync(h => h.Id == id, ct)
                ?? throw new NotFoundException("PublicHoliday", id);

            _db.PublicHolidays.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
