using Application.Common;
using Application.DTOs.Users;

namespace Application.Interfaces
{
    public interface IUserAdminService
    {
        Task<PagedResult<UserDto>> GetPagedAsync(UserQuery query, CancellationToken ct = default);
        Task<UserDto> CreateAsync(CreateUserDto dto, CancellationToken ct = default);
        Task<UserDto> UpdateRolesAsync(int id, UpdateUserRolesDto dto, CancellationToken ct = default);
        Task SuspendAsync(int id, CancellationToken ct = default);
        Task ActivateAsync(int id, CancellationToken ct = default);
        Task ResetPasswordAsync(int id, ResetPasswordDto dto, CancellationToken ct = default);
        Task<UserDto> LinkEmployeeAsync(int id, LinkEmployeeDto dto, CancellationToken ct = default);
    }
}
