using Application.DTOs.MasterData;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class DepartmentLocationService : IDepartmentLocationService
    {
        private readonly HRPayrollDbContext _db;

        public DepartmentLocationService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<DepartmentLocationItemDto>> GetByDepartmentAsync(int departmentId, CancellationToken ct = default)
        {
            var deptExists = await _db.Departments.AnyAsync(d => d.Id == departmentId, ct);
            if (!deptExists)
                throw new NotFoundException("Department", departmentId);

            return await _db.DepartmentLocations.AsNoTracking()
                .Where(dl => dl.DepartmentId == departmentId && !dl.Location.IsDeleted)
                .OrderBy(dl => dl.Location.Name)
                .Select(dl => new DepartmentLocationItemDto
                {
                    LocationId = dl.LocationId,
                    LocationName = dl.Location.Name,
                    Address = dl.Location.Address,
                    GeoLocationName = dl.Location.GeoLocation.Name
                })
                .ToListAsync(ct);
        }

        public async Task<List<DepartmentLocationItemDto>> SetAsync(int departmentId, SetDepartmentLocationsDto dto, CancellationToken ct = default)
        {
            var deptExists = await _db.Departments.AnyAsync(d => d.Id == departmentId, ct);
            if (!deptExists)
                throw new NotFoundException("Department", departmentId);

            var desired = dto.LocationIds.Distinct().ToList();
            if (desired.Count > 0)
            {
                var foundCount = await _db.Locations.CountAsync(l => desired.Contains(l.Id), ct);
                if (foundCount != desired.Count)
                    throw new DomainException("One or more specified locations do not exist.");
            }

            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            var existing = await _db.DepartmentLocations
                .Where(dl => dl.DepartmentId == departmentId)
                .ToListAsync(ct);

            var toRemove = existing.Where(dl => !desired.Contains(dl.LocationId)).ToList();
            if (toRemove.Count > 0)
                _db.DepartmentLocations.RemoveRange(toRemove);

            var existingIds = existing.Select(dl => dl.LocationId).ToHashSet();
            foreach (var locId in desired.Where(id => !existingIds.Contains(id)))
            {
                await _db.DepartmentLocations.AddAsync(new DepartmentLocation
                {
                    DepartmentId = departmentId,
                    LocationId = locId
                }, ct);
            }

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            return await GetByDepartmentAsync(departmentId, ct);
        }
    }
}
