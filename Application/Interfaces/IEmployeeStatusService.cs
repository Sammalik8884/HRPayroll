using Application.DTOs.EmployeeStatus;

namespace Application.Interfaces
{
    public interface IEmployeeStatusService
    {
        public Task<List<EmployeeStatusDto>> GetAllEmployeeStatusesAsync(CancellationToken ct=default);
        public Task<EmployeeStatusDto> GetEmployeeStatusByIdAsync(int id, CancellationToken ct = default);
        public Task<EmployeeStatusDto> CreateEmployeeStatusAsync(CreateEmployeeStatusDto employeeStatusCreateDto, CancellationToken ct = default);
        public Task<EmployeeStatusDto> UpdateEmployeeStatusAsync(int id, UpdateEmployeeStatusDto employeeStatusUpdateDto, CancellationToken ct = default);
        public Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
