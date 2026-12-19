using Application.Common;

namespace Application.DTOs.Users
{
    public class UserQuery : PagedQuery
    {
        public bool? IsActive { get; set; }
    }

    public class UserRoleSummaryDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    public class UserDto
    {
        public int Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public int? EmployeeId { get; set; }
        public string? EmployeeCode { get; set; }
        public string? EmployeeName { get; set; }
        public List<UserRoleSummaryDto> Roles { get; set; } = new();
        public DateTime CreatedAt { get; set; }
    }

    public class CreateUserDto
    {
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public int? EmployeeId { get; set; }
        public List<int> RoleIds { get; set; } = new();
    }

    public class UpdateUserRolesDto
    {
        public List<int> RoleIds { get; set; } = new();
    }

    public class ResetPasswordDto
    {
        public string NewPassword { get; set; } = string.Empty;
    }

    public class LinkEmployeeDto
    {
        public int? EmployeeId { get; set; }
    }
}
