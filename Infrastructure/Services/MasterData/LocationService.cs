using Application.Common;
using Application.DTOs.MasterData;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class LocationService : ILocationService
    {
        private readonly HRPayrollDbContext _db;

        public LocationService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<LocationDto>> GetPagedAsync(LocationQuery query, CancellationToken ct = default)
        {
            var q = _db.Locations.AsNoTracking();

            if (query.GeoLocationId.HasValue)
                q = q.Where(l => l.GeoLocationId == query.GeoLocationId.Value);

            if (query.IsActive.HasValue)
                q = q.Where(l => l.IsActive == query.IsActive.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim();
                q = q.Where(l => l.Name.Contains(s) || l.Address.Contains(s) || l.GeoLocation.Name.Contains(s));
            }

            q = (query.SortBy?.ToLowerInvariant(), query.SortDesc) switch
            {
                ("geolocation", true) => q.OrderByDescending(l => l.GeoLocation.Name),
                ("geolocation", false) => q.OrderBy(l => l.GeoLocation.Name),
                ("name", true) => q.OrderByDescending(l => l.Name),
                _ => q.OrderBy(l => l.Name)
            };

            return await q.Select(l => new LocationDto
            {
                Id = l.Id,
                Name = l.Name,
                Address = l.Address,
                GeoLocationId = l.GeoLocationId,
                GeoLocationName = l.GeoLocation.Name,
                IsActive = l.IsActive
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<LocationDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.Locations.AsNoTracking()
                .Where(l => l.Id == id)
                .Select(l => new LocationDto
                {
                    Id = l.Id,
                    Name = l.Name,
                    Address = l.Address,
                    GeoLocationId = l.GeoLocationId,
                    GeoLocationName = l.GeoLocation.Name,
                    IsActive = l.IsActive
                })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("Location", id);
        }

        public async Task<LocationDto> CreateAsync(CreateLocationDto dto, CancellationToken ct = default)
        {
            var geoExists = await _db.GeoLocations.AnyAsync(g => g.Id == dto.GeoLocationId, ct);
            if (!geoExists)
                throw new NotFoundException("GeoLocation", dto.GeoLocationId);

            var entity = new Location
            {
                Name = dto.Name.Trim(),
                Address = dto.Address.Trim(),
                GeoLocationId = dto.GeoLocationId,
                IsActive = true
            };

            await _db.Locations.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<LocationDto> UpdateAsync(int id, UpdateLocationDto dto, CancellationToken ct = default)
        {
            var entity = await _db.Locations.FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException("Location", id);

            var geoExists = await _db.GeoLocations.AnyAsync(g => g.Id == dto.GeoLocationId, ct);
            if (!geoExists)
                throw new NotFoundException("GeoLocation", dto.GeoLocationId);

            entity.Name = dto.Name.Trim();
            entity.Address = dto.Address.Trim();
            entity.GeoLocationId = dto.GeoLocationId;
            entity.IsActive = dto.IsActive;

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Locations.FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException("Location", id);

            var assigned = await _db.DepartmentLocations.AnyAsync(dl => dl.LocationId == id && !dl.Department.IsDeleted, ct);
            if (assigned)
                throw new ConflictException("Cannot delete a location assigned to departments.");

            _db.Locations.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
