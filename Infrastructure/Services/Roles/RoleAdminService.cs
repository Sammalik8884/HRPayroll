using Application.DTOs.Roles;
using Application.Exceptions;
using Application.Interfaces;
using Application.Security;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Roles
{
    public class RoleAdminService : IRoleAdminService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IPermissionService _permissionService;

        public RoleAdminService(HRPayrollDbContext db, IPermissionService permissionService)
        {
            _db = db;
            _permissionService = permissionService;
        }

        public async Task<List<RoleDto>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.Roles.AsNoTracking()
                .OrderBy(r => r.Name)
                .Select(r => new RoleDto
                {
                    Id = r.Id,
                    Name = r.Name,
                    Description = r.Description,
                    IsActive = r.IsActive,
                    UserCount = r.UserRoles.Count(ur => !ur.User.IsDeleted),
                    Permissions = r.RolePermissions.Select(rp => rp.PermissionCode).OrderBy(x => x).ToList()
                })
                .ToListAsync(ct);
        }

        public Task<List<PermissionGroupDto>> GetPermissionsCatalogAsync()
        {
            var groups = Permissions.All
                .GroupBy(code => code.Split('.')[0])
                .OrderBy(g => g.Key)
                .Select(g => new PermissionGroupDto
                {
                    Module = g.Key,
                    Permissions = g.ToList()
                })
                .ToList();

            return Task.FromResult(groups);
        }

        public async Task<RoleDto> CreateAsync(CreateRoleDto dto, CancellationToken ct = default)
        {
            var name = dto.Name.Trim();
            var exists = await _db.Roles.AnyAsync(r => r.Name == name, ct);
            if (exists)
                throw new ConflictException($"Role '{name}' already exists.");

            var role = new Role
            {
                Name = name,
                Description = dto.Description.Trim(),
                IsActive = true
            };

            await _db.Roles.AddAsync(role, ct);
            await _db.SaveChangesAsync(ct);

            return new RoleDto
            {
                Id = role.Id,
                Name = role.Name,
                Description = role.Description,
                IsActive = role.IsActive,
                UserCount = 0,
                Permissions = new List<string>()
            };
        }

        public async Task<RoleDto> UpdateAsync(int id, UpdateRoleDto dto, CancellationToken ct = default)
        {
            var role = await _db.Roles.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException("Role", id);

            var name = dto.Name.Trim();
            var dup = await _db.Roles.AnyAsync(r => r.Id != id && r.Name == name, ct);
            if (dup)
                throw new ConflictException($"Role '{name}' already exists.");

            if (string.Equals(role.Name, "Admin", StringComparison.OrdinalIgnoreCase) && !dto.IsActive)
                throw new ConflictException("The Admin role cannot be deactivated.");

            role.Name = name;
            role.Description = dto.Description.Trim();
            role.IsActive = dto.IsActive;

            await _db.SaveChangesAsync(ct);
            _permissionService.InvalidateAll();

            return await _db.Roles.AsNoTracking()
                .Where(r => r.Id == id)
                .Select(r => new RoleDto
                {
                    Id = r.Id,
                    Name = r.Name,
                    Description = r.Description,
                    IsActive = r.IsActive,
                    UserCount = r.UserRoles.Count(ur => !ur.User.IsDeleted),
                    Permissions = r.RolePermissions.Select(rp => rp.PermissionCode).OrderBy(x => x).ToList()
                })
                .FirstAsync(ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var role = await _db.Roles.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException("Role", id);

            if (string.Equals(role.Name, "Admin", StringComparison.OrdinalIgnoreCase))
                throw new ConflictException("The Admin role cannot be deleted.");

            var hasUsers = await _db.UserRoles.AnyAsync(ur => ur.RoleId == id && !ur.User.IsDeleted, ct);
            if (hasUsers)
                throw new ConflictException("Cannot delete a role assigned to existing users.");

            _db.Roles.Remove(role);
            await _db.SaveChangesAsync(ct);
            _permissionService.InvalidateAll();
        }

        public async Task<RoleDto> SetPermissionsAsync(int id, SetRolePermissionsDto dto, CancellationToken ct = default)
        {
            var role = await _db.Roles.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException("Role", id);

            var validSet = new HashSet<string>(Permissions.All, StringComparer.Ordinal) { Permissions.Wildcard };
            var desired = dto.Codes.Where(c => !string.IsNullOrWhiteSpace(c)).Select(c => c.Trim()).Distinct().ToList();

            var invalid = desired.Where(c => !validSet.Contains(c)).ToList();
            if (invalid.Count > 0)
                throw new Application.Exceptions.ValidationException(
                    "Invalid permission codes.",
                    invalid.Select(c => $"Unknown permission code: {c}").ToList());

            var existing = await _db.RolePermissions.Where(rp => rp.RoleId == id).ToListAsync(ct);
            var toRemove = existing.Where(rp => !desired.Contains(rp.PermissionCode)).ToList();
            if (toRemove.Count > 0)
                _db.RolePermissions.RemoveRange(toRemove);

            var currentCodes = existing.Select(rp => rp.PermissionCode).ToHashSet(StringComparer.Ordinal);
            foreach (var code in desired.Where(c => !currentCodes.Contains(c)))
            {
                await _db.RolePermissions.AddAsync(new RolePermission { RoleId = id, PermissionCode = code }, ct);
            }

            await _db.SaveChangesAsync(ct);
            _permissionService.InvalidateAll();

            return await _db.Roles.AsNoTracking()
                .Where(r => r.Id == id)
                .Select(r => new RoleDto
                {
                    Id = r.Id,
                    Name = r.Name,
                    Description = r.Description,
                    IsActive = r.IsActive,
                    UserCount = r.UserRoles.Count(ur => !ur.User.IsDeleted),
                    Permissions = r.RolePermissions.Select(rp => rp.PermissionCode).OrderBy(x => x).ToList()
                })
                .FirstAsync(ct);
        }
    }
}
