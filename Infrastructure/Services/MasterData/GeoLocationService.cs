using Application.DTOs.MasterData;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.MasterData
{
    public class GeoLocationService : IGeoLocationService
    {
        private readonly HRPayrollDbContext _db;

        public GeoLocationService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<GeoNodeDto>> GetTreeAsync(CancellationToken ct = default)
        {
            return await _db.Database.SqlQuery<GeoNodeDto>($@"
                WITH LocationTree AS (
                    SELECT Id, Name, Type, ParentId, 0 AS Level, CAST(Name AS NVARCHAR(500)) AS Path
                    FROM GeoLocations
                    WHERE ParentId IS NULL AND IsDeleted = 0
                    UNION ALL
                    SELECT g.Id, g.Name, g.Type, g.ParentId, lt.Level + 1, CAST(lt.Path + N' > ' + g.Name AS NVARCHAR(500))
                    FROM GeoLocations g
                    INNER JOIN LocationTree lt ON g.ParentId = lt.Id
                    WHERE g.IsDeleted = 0
                )
                SELECT Id, Name, Type, ParentId, Level, Path
                FROM LocationTree
                ORDER BY Path
                OPTION (MAXRECURSION 20)").ToListAsync(ct);
        }

        public async Task<List<GeoLocationDto>> GetChildrenAsync(int id, CancellationToken ct = default)
        {
            var exists = await _db.GeoLocations.AnyAsync(g => g.Id == id, ct);
            if (!exists)
                throw new NotFoundException("GeoLocation", id);

            return await _db.GeoLocations.AsNoTracking()
                .Where(g => g.ParentId == id)
                .OrderBy(g => g.Name)
                .Select(g => new GeoLocationDto
                {
                    Id = g.Id,
                    Name = g.Name,
                    Type = g.Type,
                    ParentId = g.ParentId,
                    ParentName = g.Parent != null ? g.Parent.Name : null
                })
                .ToListAsync(ct);
        }

        public async Task<List<GeoNodeDto>> GetDescendantsAsync(int id, CancellationToken ct = default)
        {
            var exists = await _db.GeoLocations.AnyAsync(g => g.Id == id, ct);
            if (!exists)
                throw new NotFoundException("GeoLocation", id);

            return await _db.Database.SqlQuery<GeoNodeDto>($@"
                WITH Descendants AS (
                    SELECT Id, Name, Type, ParentId, 1 AS Level, CAST(Name AS NVARCHAR(500)) AS Path
                    FROM GeoLocations
                    WHERE ParentId = {id} AND IsDeleted = 0
                    UNION ALL
                    SELECT g.Id, g.Name, g.Type, g.ParentId, d.Level + 1, CAST(d.Path + N' > ' + g.Name AS NVARCHAR(500))
                    FROM GeoLocations g
                    INNER JOIN Descendants d ON g.ParentId = d.Id
                    WHERE g.IsDeleted = 0
                )
                SELECT Id, Name, Type, ParentId, Level, Path
                FROM Descendants
                ORDER BY Path
                OPTION (MAXRECURSION 20)").ToListAsync(ct);
        }

        public async Task<GeoLocationDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.GeoLocations.AsNoTracking()
                .Where(g => g.Id == id)
                .Select(g => new GeoLocationDto
                {
                    Id = g.Id,
                    Name = g.Name,
                    Type = g.Type,
                    ParentId = g.ParentId,
                    ParentName = g.Parent != null ? g.Parent.Name : null
                })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("GeoLocation", id);
        }

        public async Task<GeoLocationDto> CreateAsync(CreateGeoLocationDto dto, CancellationToken ct = default)
        {
            if (dto.ParentId.HasValue)
            {
                var parentExists = await _db.GeoLocations.AnyAsync(g => g.Id == dto.ParentId.Value, ct);
                if (!parentExists)
                    throw new NotFoundException("Parent GeoLocation", dto.ParentId.Value);
            }

            var entity = new GeoLocation
            {
                Name = dto.Name.Trim(),
                Type = dto.Type.Trim(),
                ParentId = dto.ParentId
            };

            await _db.GeoLocations.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<GeoLocationDto> UpdateAsync(int id, UpdateGeoLocationDto dto, CancellationToken ct = default)
        {
            var entity = await _db.GeoLocations.FirstOrDefaultAsync(g => g.Id == id, ct)
                ?? throw new NotFoundException("GeoLocation", id);

            if (dto.ParentId.HasValue)
            {
                if (dto.ParentId.Value == id)
                    throw new DomainException("A geo-location cannot be its own parent.");

                var parentExists = await _db.GeoLocations.AnyAsync(g => g.Id == dto.ParentId.Value, ct);
                if (!parentExists)
                    throw new NotFoundException("Parent GeoLocation", dto.ParentId.Value);

                var descendants = await GetDescendantsAsync(id, ct);
                if (descendants.Any(d => d.Id == dto.ParentId.Value))
                    throw new DomainException("Cannot assign a descendant as parent (would create a cycle).");
            }

            entity.Name = dto.Name.Trim();
            entity.Type = dto.Type.Trim();
            entity.ParentId = dto.ParentId;

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.GeoLocations.FirstOrDefaultAsync(g => g.Id == id, ct)
                ?? throw new NotFoundException("GeoLocation", id);

            var hasChildren = await _db.GeoLocations.AnyAsync(g => g.ParentId == id, ct);
            if (hasChildren)
                throw new ConflictException("Cannot delete a geo-location that has child geo-locations.");

            var hasLocations = await _db.Locations.AnyAsync(l => l.GeoLocationId == id, ct);
            if (hasLocations)
                throw new ConflictException("Cannot delete a geo-location linked to existing locations.");

            _db.GeoLocations.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
