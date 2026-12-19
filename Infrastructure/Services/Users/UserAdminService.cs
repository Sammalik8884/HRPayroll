using Application.Common;
using Application.DTOs.Users;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Users
{
    public class UserAdminService : IUserAdminService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IPasswordHasher _hasher;
        private readonly IPermissionService _permissionService;

        public UserAdminService(HRPayrollDbContext db, IPasswordHasher hasher, IPermissionService permissionService)
        {
            _db = db;
            _hasher = hasher;
            _permissionService = permissionService;
        }

        public async Task<PagedResult<UserDto>> GetPagedAsync(UserQuery query, CancellationToken ct = default)
        {
            var q = _db.Users.AsNoTracking();

            if (query.IsActive.HasValue)
                q = q.Where(u => u.IsActive == query.IsActive.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim();
                q = q.Where(u => u.FullName.Contains(s) || u.Email.Contains(s));
            }

            q = (query.SortBy?.ToLowerInvariant(), query.SortDesc) switch
            {
                ("email", true) => q.OrderByDescending(u => u.Email),
                ("email", false) => q.OrderBy(u => u.Email),
                ("createdat", true) => q.OrderByDescending(u => u.CreatedAt),
                ("createdat", false) => q.OrderBy(u => u.CreatedAt),
                ("fullname", true) => q.OrderByDescending(u => u.FullName),
                _ => q.OrderBy(u => u.FullName)
            };

            var projected = q.Select(u => new UserDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email,
                IsActive = u.IsActive,
                EmployeeId = u.EmployeeId,
                EmployeeCode = u.EmployeeId != null ? u.Employee.EmployeeCode : null,
                EmployeeName = u.EmployeeId != null ? (u.Employee.FirstName + " " + u.Employee.LastName) : null,
                Roles = u.UserRoles
                    .Where(ur => !ur.Role.IsDeleted)
                    .Select(ur => new UserRoleSummaryDto { Id = ur.RoleId, Name = ur.Role.Name })
                    .ToList(),
                CreatedAt = u.CreatedAt
            });

            return await projected.ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<UserDto> CreateAsync(CreateUserDto dto, CancellationToken ct = default)
        {
            var emailExists = await _db.Users.IgnoreQueryFilters().AnyAsync(u => u.Email == dto.Email, ct);
            if (emailExists)
                throw new ConflictException($"A user with email '{dto.Email}' already exists.");

            Employee? targetEmp = null;
            if (dto.EmployeeId.HasValue)
            {
                targetEmp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == dto.EmployeeId.Value, ct)
                    ?? throw new NotFoundException("Employee", dto.EmployeeId.Value);

                if (targetEmp.UserId.HasValue || await _db.Users.AnyAsync(u => u.EmployeeId == dto.EmployeeId.Value, ct))
                    throw new ConflictException("Selected employee is already linked to another user account.");
            }

            var roleIds = dto.RoleIds.Distinct().ToList();
            if (roleIds.Count > 0)
            {
                var validCount = await _db.Roles.CountAsync(r => roleIds.Contains(r.Id), ct);
                if (validCount != roleIds.Count)
                    throw new DomainException("One or more specified roles do not exist.");
            }

            var user = new User
            {
                FullName = dto.FullName.Trim(),
                Email = dto.Email.Trim(),
                PasswordHash = _hasher.Hash(dto.Password),
                EmployeeId = dto.EmployeeId,
                IsActive = true
            };

            await _db.Users.AddAsync(user, ct);
            foreach (var roleId in roleIds)
            {
                await _db.UserRoles.AddAsync(new UserRole { User = user, RoleId = roleId }, ct);
            }

            await _db.SaveChangesAsync(ct);
            if (targetEmp is not null)
            {
                targetEmp.UserId = user.Id;
                await _db.SaveChangesAsync(ct);
            }
            _permissionService.Invalidate(user.Id);
            return await GetSingleDtoAsync(user.Id, ct);
        }

        public async Task<UserDto> UpdateRolesAsync(int id, UpdateUserRolesDto dto, CancellationToken ct = default)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                ?? throw new NotFoundException("User", id);

            var desired = dto.RoleIds.Distinct().ToList();
            if (desired.Count > 0)
            {
                var validCount = await _db.Roles.CountAsync(r => desired.Contains(r.Id), ct);
                if (validCount != desired.Count)
                    throw new DomainException("One or more specified roles do not exist.");
            }

            var existing = await _db.UserRoles.Where(ur => ur.UserId == user.Id).ToListAsync(ct);
            var toRemove = existing.Where(ur => !desired.Contains(ur.RoleId)).ToList();
            if (toRemove.Count > 0)
                _db.UserRoles.RemoveRange(toRemove);

            var existingIds = existing.Select(ur => ur.RoleId).ToHashSet();
            foreach (var roleId in desired.Where(r => !existingIds.Contains(r)))
            {
                await _db.UserRoles.AddAsync(new UserRole { UserId = user.Id, RoleId = roleId }, ct);
            }

            await _db.SaveChangesAsync(ct);
            _permissionService.Invalidate(id);
            return await GetSingleDtoAsync(id, ct);
        }

        public async Task SuspendAsync(int id, CancellationToken ct = default)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                ?? throw new NotFoundException("User", id);
            user.IsActive = false;
            user.RefreshToken = null;
            user.RefreshTokenExpiry = null;
            await _db.SaveChangesAsync(ct);
            _permissionService.Invalidate(id);
        }

        public async Task ActivateAsync(int id, CancellationToken ct = default)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                ?? throw new NotFoundException("User", id);
            user.IsActive = true;
            await _db.SaveChangesAsync(ct);
            _permissionService.Invalidate(id);
        }

        public async Task ResetPasswordAsync(int id, ResetPasswordDto dto, CancellationToken ct = default)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                ?? throw new NotFoundException("User", id);
            user.PasswordHash = _hasher.Hash(dto.NewPassword);
            user.RefreshToken = null;
            user.RefreshTokenExpiry = null;
            await _db.SaveChangesAsync(ct);
        }

        public async Task<UserDto> LinkEmployeeAsync(int id, LinkEmployeeDto dto, CancellationToken ct = default)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                ?? throw new NotFoundException("User", id);

            var previousEmployees = await _db.Employees.Where(e => e.UserId == user.Id).ToListAsync(ct);
            foreach (var prev in previousEmployees)
            {
                prev.UserId = null;
            }

            if (dto.EmployeeId.HasValue)
            {
                var targetEmp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == dto.EmployeeId.Value, ct)
                    ?? throw new NotFoundException("Employee", dto.EmployeeId.Value);

                var otherUsers = await _db.Users
                    .Where(u => u.Id != user.Id && u.EmployeeId == targetEmp.Id)
                    .ToListAsync(ct);
                foreach (var other in otherUsers)
                {
                    other.EmployeeId = null;
                }

                targetEmp.UserId = user.Id;
            }

            user.EmployeeId = dto.EmployeeId;
            await _db.SaveChangesAsync(ct);
            return await GetSingleDtoAsync(id, ct);
        }

        private async Task<UserDto> GetSingleDtoAsync(int id, CancellationToken ct)
        {
            return await _db.Users.AsNoTracking()
                .Where(u => u.Id == id)
                .Select(u => new UserDto
                {
                    Id = u.Id,
                    FullName = u.FullName,
                    Email = u.Email,
                    IsActive = u.IsActive,
                    EmployeeId = u.EmployeeId,
                    EmployeeCode = u.EmployeeId != null ? u.Employee.EmployeeCode : null,
                    EmployeeName = u.EmployeeId != null ? (u.Employee.FirstName + " " + u.Employee.LastName) : null,
                    Roles = u.UserRoles
                        .Where(ur => !ur.Role.IsDeleted)
                        .Select(ur => new UserRoleSummaryDto { Id = ur.RoleId, Name = ur.Role.Name })
                        .ToList(),
                    CreatedAt = u.CreatedAt
                })
                .FirstAsync(ct);
        }
    }
}
