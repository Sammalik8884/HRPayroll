using Application.Common;
using Application.DTOs.MasterData;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class LeaveTypeService : ILeaveTypeService
    {
        private readonly HRPayrollDbContext _db;

        public LeaveTypeService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<LeaveTypeDto>> GetPagedAsync(PagedQuery query, CancellationToken ct = default)
        {
            var q = _db.LeaveTypes.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim();
                q = q.Where(lt => lt.Name.Contains(s));
            }

            q = query.SortDesc ? q.OrderByDescending(lt => lt.Name) : q.OrderBy(lt => lt.Name);

            return await q.Select(lt => new LeaveTypeDto
            {
                Id = lt.Id,
                Name = lt.Name,
                IsPaid = lt.IsPaid,
                IsCarryForwardable = lt.IsCarryForwardable,
                MaxCarryForwardDays = lt.MaxCarryForwardDays
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<LeaveTypeDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.LeaveTypes.AsNoTracking()
                .Where(lt => lt.Id == id)
                .Select(lt => new LeaveTypeDto
                {
                    Id = lt.Id,
                    Name = lt.Name,
                    IsPaid = lt.IsPaid,
                    IsCarryForwardable = lt.IsCarryForwardable,
                    MaxCarryForwardDays = lt.MaxCarryForwardDays
                })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("LeaveType", id);
        }

        public async Task<LeaveTypeDto> CreateAsync(CreateLeaveTypeDto dto, CancellationToken ct = default)
        {
            var name = dto.Name.Trim();
            if (await _db.LeaveTypes.AnyAsync(lt => lt.Name == name, ct))
                throw new ConflictException($"Leave type '{name}' already exists.");

            var entity = new LeaveType
            {
                Name = name,
                IsPaid = dto.IsPaid,
                IsCarryForwardable = dto.IsCarryForwardable,
                MaxCarryForwardDays = dto.IsCarryForwardable ? dto.MaxCarryForwardDays : 0
            };

            await _db.LeaveTypes.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<LeaveTypeDto> UpdateAsync(int id, UpdateLeaveTypeDto dto, CancellationToken ct = default)
        {
            var entity = await _db.LeaveTypes.FirstOrDefaultAsync(lt => lt.Id == id, ct)
                ?? throw new NotFoundException("LeaveType", id);

            var name = dto.Name.Trim();
            if (await _db.LeaveTypes.AnyAsync(lt => lt.Id != id && lt.Name == name, ct))
                throw new ConflictException($"Leave type '{name}' already exists.");

            entity.Name = name;
            entity.IsPaid = dto.IsPaid;
            entity.IsCarryForwardable = dto.IsCarryForwardable;
            entity.MaxCarryForwardDays = dto.IsCarryForwardable ? dto.MaxCarryForwardDays : 0;

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.LeaveTypes.FirstOrDefaultAsync(lt => lt.Id == id, ct)
                ?? throw new NotFoundException("LeaveType", id);

            var inUse = await _db.EmployeeLeaves.AnyAsync(l => l.LeaveTypeId == id, ct)
                || await _db.GradeLeaves.AnyAsync(g => g.LeaveTypeId == id, ct)
                || await _db.LeaveForwards.AnyAsync(f => f.LeaveTypeId == id, ct)
                || await _db.LeaveEncashes.AnyAsync(e => e.LeaveTypeId == id, ct);

            if (inUse)
                throw new ConflictException("Cannot delete a leave type that is referenced by quotas or leave records.");

            _db.LeaveTypes.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
