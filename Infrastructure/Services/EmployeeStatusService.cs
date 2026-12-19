using Application.DTOs.EmployeeStatus;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;

namespace Infrastructure.Services
{
    public class EmployeeStatusService : IEmployeeStatusService
    {
        private readonly IUnitOfWork _unitOfwork;
        public EmployeeStatusService(IUnitOfWork unitOfWork)
        {
            _unitOfwork = unitOfWork;
        }
        public async Task<List<EmployeeStatusDto>> GetAllEmployeeStatusesAsync(CancellationToken ct = default)
        {
            var employeeStatuses = await _unitOfwork.Repository<EmployeeStatus>().GetAllAsync(ct);
            return employeeStatuses.Select(es => new EmployeeStatusDto
            {
                Id = es.Id,
                Name = es.Name,
            }).ToList();
        }
        public async Task<EmployeeStatusDto> GetEmployeeStatusByIdAsync(int id, CancellationToken ct = default)
        {
            var employeeStatus = await _unitOfwork.Repository<EmployeeStatus>().GetIdAsync(id, ct);
            if (employeeStatus == null)
            {
                throw new NotFoundException("EmployeeStatus", id);
            }
            return new EmployeeStatusDto
            {
                Id = employeeStatus.Id,
                Name = employeeStatus.Name,
            };
        }
        public async Task<EmployeeStatusDto> CreateEmployeeStatusAsync(CreateEmployeeStatusDto employeeStatusCreateDto, CancellationToken ct = default)
        {
            var employeeStatus = new EmployeeStatus
            {
                Name = employeeStatusCreateDto.Name,
            };
            await _unitOfwork.Repository<EmployeeStatus>().AddAsync(employeeStatus, ct);
            await _unitOfwork.CommitAsync(ct);
            return new EmployeeStatusDto
            {
                Id = employeeStatus.Id,
                Name = employeeStatus.Name,
            };
        }
        public async Task<EmployeeStatusDto> UpdateEmployeeStatusAsync(int id, UpdateEmployeeStatusDto employeeStatusUpdateDto, CancellationToken ct = default)
        {
            var employeeStatus = await _unitOfwork.Repository<EmployeeStatus>().GetIdAsync(id, ct);
            if (employeeStatus == null)
            {
                throw new NotFoundException("EmployeeStatus", id);
            }
            employeeStatus.Name = employeeStatusUpdateDto.Name;
            _unitOfwork.Repository<EmployeeStatus>().Update(employeeStatus);
            await _unitOfwork.CommitAsync(ct);
            return new EmployeeStatusDto
            {
                Id = employeeStatus.Id,
                Name = employeeStatus.Name,
            };
        }
        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var employeeStatus = await _unitOfwork.Repository<EmployeeStatus>().GetIdAsync(id, ct);
            if (employeeStatus == null)
            {
                throw new NotFoundException("EmployeeStatus", id);
            }
            _unitOfwork.Repository<EmployeeStatus>().Delete(employeeStatus);
            await _unitOfwork.CommitAsync(ct);
        }
    }
}

