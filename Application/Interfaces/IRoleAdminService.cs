using Application.DTOs.Roles;

namespace Application.Interfaces
{
    public interface IRoleAdminService
    {
        Task<List<RoleDto>> GetAllAsync(CancellationToken ct = default);
        Task<List<PermissionGroupDto>> GetPermissionsCatalogAsync();
        Task<RoleDto> CreateAsync(CreateRoleDto dto, CancellationToken ct = default);
        Task<RoleDto> UpdateAsync(int id, UpdateRoleDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
        Task<RoleDto> SetPermissionsAsync(int id, SetRolePermissionsDto dto, CancellationToken ct = default);
    }
}
