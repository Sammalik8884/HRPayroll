using Application.DTOs.Department;

namespace Application.Interfaces
{
    public interface IDepartmentService
    {
        public Task<List<DepartmentDto>> GetAllAsync(CancellationToken ct =default);
        public Task<DepartmentDto> GetByIdAsync(int id, CancellationToken ct = default);
        public Task<DepartmentDto> CreateDepartmentAsync(CreateDepartmentDto departmentCreateDto, CancellationToken ct = default);
        public Task<DepartmentDto> UpdateDepartmentAsync(int id, UpdateDepartmentDto departmentUpdateDto, CancellationToken ct = default);
        public Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
