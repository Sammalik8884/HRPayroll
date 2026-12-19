using Application.Common;
using Application.DTOs.MasterData;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class FiscalCalendarService : IFiscalCalendarService
    {
        private readonly HRPayrollDbContext _db;

        public FiscalCalendarService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<FiscalCalendarDto>> GetPagedAsync(PagedQuery query, CancellationToken ct = default)
        {
            var q = _db.FiscalCalendars.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(query.Search) && int.TryParse(query.Search.Trim(), out var yr))
                q = q.Where(f => f.Year == yr);

            q = query.SortDesc ? q.OrderBy(f => f.Year) : q.OrderByDescending(f => f.Year);

            return await q.Select(f => new FiscalCalendarDto
            {
                Id = f.Id,
                Year = f.Year,
                StartDate = f.StartDate,
                EndDate = f.EndDate,
                IsCurrent = f.IsCurrent
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<FiscalCalendarDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.FiscalCalendars.AsNoTracking()
                .Where(f => f.Id == id)
                .Select(f => new FiscalCalendarDto
                {
                    Id = f.Id,
                    Year = f.Year,
                    StartDate = f.StartDate,
                    EndDate = f.EndDate,
                    IsCurrent = f.IsCurrent
                })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("FiscalCalendar", id);
        }

        public async Task<FiscalCalendarDto> CreateAsync(CreateFiscalCalendarDto dto, CancellationToken ct = default)
        {
            if (await _db.FiscalCalendars.AnyAsync(f => f.Year == dto.Year, ct))
                throw new ConflictException($"Fiscal calendar for year {dto.Year} already exists.");

            var entity = new FiscalCalendar
            {
                Year = dto.Year,
                StartDate = dto.StartDate.Date,
                EndDate = dto.EndDate.Date,
                IsCurrent = dto.IsCurrent
            };

            await _db.FiscalCalendars.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct); // Filtered unique index enforces single IsCurrent=1 -> 409 via ExceptionMiddleware
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<FiscalCalendarDto> UpdateAsync(int id, UpdateFiscalCalendarDto dto, CancellationToken ct = default)
        {
            var entity = await _db.FiscalCalendars.FirstOrDefaultAsync(f => f.Id == id, ct)
                ?? throw new NotFoundException("FiscalCalendar", id);

            if (await _db.FiscalCalendars.AnyAsync(f => f.Id != id && f.Year == dto.Year, ct))
                throw new ConflictException($"Fiscal calendar for year {dto.Year} already exists.");

            entity.Year = dto.Year;
            entity.StartDate = dto.StartDate.Date;
            entity.EndDate = dto.EndDate.Date;
            entity.IsCurrent = dto.IsCurrent;

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<FiscalCalendarDto> SetCurrentAsync(int id, CancellationToken ct = default)
        {
            var target = await _db.FiscalCalendars.FirstOrDefaultAsync(f => f.Id == id, ct)
                ?? throw new NotFoundException("FiscalCalendar", id);

            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            var currentRows = await _db.FiscalCalendars.Where(f => f.IsCurrent && f.Id != id).ToListAsync(ct);
            foreach (var row in currentRows)
            {
                row.IsCurrent = false;
            }
            if (currentRows.Count > 0)
                await _db.SaveChangesAsync(ct);

            target.IsCurrent = true;
            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            return await GetByIdAsync(target.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.FiscalCalendars.FirstOrDefaultAsync(f => f.Id == id, ct)
                ?? throw new NotFoundException("FiscalCalendar", id);

            if (entity.IsCurrent)
                throw new ConflictException("Cannot delete the current fiscal calendar.");

            _db.FiscalCalendars.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
