using Application.DTOs.Department;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;
using System.ComponentModel.DataAnnotations;

namespace Infrastructure.Services
{
    public class DepartmentService : IDepartmentService
    {
        private readonly IUnitOfWork _unitofwork;
        public DepartmentService(IUnitOfWork unitofwork)
        {
            _unitofwork = unitofwork;
        }
        public async Task<List<DepartmentDto>> GetAllAsync(CancellationToken ct = default)
        {
            var departments = await _unitofwork.Repository<Department>().GetAllAsync(ct);

            var result = new List<DepartmentDto>();
            foreach (var d in departments)
            {
                var company = await _unitofwork.Repository<Company>().GetIdAsync(d.CompanyId, ct);
                Department? parent = null;
                if (d.ParentId.HasValue)
                    parent = await _unitofwork.Repository<Department>().GetIdAsync(d.ParentId.Value, ct);

                result.Add(new DepartmentDto
                {
                    Id          = d.Id,
                    Name        = d.Name,
                    CompanyId   = d.CompanyId,
                    CompanyName = company?.Name ?? string.Empty,
                    ParentId    = d.ParentId,
                    ParentName  = parent?.Name ?? string.Empty,
                });
            }
            return result;
        }
        public async Task<DepartmentDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var department = await _unitofwork.Repository<Department>().GetIdAsync(id, ct);
            if (department == null)
                throw new NotFoundException(nameof(Department), id);

            var company = await _unitofwork.Repository<Company>().GetIdAsync(department.CompanyId, ct);

            Department? parent = null;
            if (department.ParentId.HasValue)
                parent = await _unitofwork.Repository<Department>().GetIdAsync(department.ParentId.Value, ct);

            return new DepartmentDto
            {
                Id          = department.Id,
                Name        = department.Name,
                CompanyId   = department.CompanyId,
                CompanyName = company?.Name ?? string.Empty,
                ParentId    = department.ParentId,
                ParentName  = parent?.Name ?? string.Empty,
            };
        }
        public async Task<DepartmentDto> CreateDepartmentAsync(CreateDepartmentDto createDepartmentDto, CancellationToken ct = default)
        {

            var companyId = createDepartmentDto.CompanyId;
            if (companyId <= 0)
            {
                throw new Application.Exceptions.ValidationException(
                    "CompanyId is required",
                    new List<string> { "CompanyId is required" });
            }
            var company = await _unitofwork.Repository<Company>().GetIdAsync(companyId, ct);
            if (company == null)
            {
                throw new NotFoundException(nameof(Company), companyId);
            }


Department? parent = null;
            if (createDepartmentDto.ParentId.HasValue)
            {
                parent = await _unitofwork.Repository<Department>()
                    .GetIdAsync(createDepartmentDto.ParentId.Value, ct);

                if (parent == null)
                {
                    throw new NotFoundException("Parent department", createDepartmentDto.ParentId.Value);
                }

                if (parent.CompanyId != companyId)
                {
                    throw new Application.Exceptions.ValidationException(
                        "Parent department must belong to the same company",
                        new List<string> { "Parent department must belong to the same company" });
                }

               
            }

            var department = new Department
            {
                Name = createDepartmentDto.Name,
                CompanyId = companyId,
                ParentId = createDepartmentDto.ParentId
            };
            await _unitofwork.Repository<Department>().AddAsync(department, ct);
            await _unitofwork.CommitAsync(ct);
            return new DepartmentDto
            {
                Id = department.Id,
                Name = department.Name,
                CompanyId = department.CompanyId,
                CompanyName = company.Name,
                ParentId = department.ParentId,
                ParentName = parent?.Name ?? string.Empty
               
            };
        }
        public async Task<DepartmentDto> UpdateDepartmentAsync(int id, UpdateDepartmentDto updateDepartmentDto, CancellationToken ct = default)
        {
            var department = await _unitofwork.Repository<Department>().GetIdAsync(id, ct);
            if (department == null)
                throw new NotFoundException(nameof(Department), id);

            department.Name = updateDepartmentDto.Name;
            _unitofwork.Repository<Department>().Update(department);
            await _unitofwork.CommitAsync(ct);

            var company = await _unitofwork.Repository<Company>().GetIdAsync(department.CompanyId, ct);

            Department? parent = null;
            if (department.ParentId.HasValue)
                parent = await _unitofwork.Repository<Department>().GetIdAsync(department.ParentId.Value, ct);

            return new DepartmentDto
            {
                Id          = department.Id,
                Name        = department.Name,
                CompanyId   = department.CompanyId,
                CompanyName = company?.Name ?? string.Empty,
                ParentId    = department.ParentId,
                ParentName  = parent?.Name ?? string.Empty,
            };
        }
        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var department = await _unitofwork.Repository<Department>().GetIdAsync(id, ct);
            
            if (department == null)
            {
                throw new NotFoundException(nameof(Department), id);

            }

            var hasEmployees = await _unitofwork.Repository<Employee>()
                .AnyAsync(e => e.DepartmentId == id, ct);
            if (hasEmployees)
            {
                throw new Application.Exceptions.ValidationException(
                    "Cannot delete department with employees",
                    new List<string> { "Cannot delete department with employees" });
            }

            _unitofwork.Repository<Department>().Delete(department);
            await _unitofwork.CommitAsync(ct);
        }
    }
}
