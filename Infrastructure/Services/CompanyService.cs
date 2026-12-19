using Application.DTOs.Company;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services
{
    public class CompanyService : ICompanyService
    {
        private readonly HRPayrollDbContext _db;

        public CompanyService(HRPayrollDbContext db)
        {
            _db = db;
        }

        private static void ValidateCompanyFields(string? name, string? address, string? phone, string? email, string? logoPath)
        {
            var errors = new List<string>();
            if (string.IsNullOrWhiteSpace(name)) errors.Add("Company name is required.");
            else if (name.Trim().Length > 100) errors.Add("Company name cannot exceed 100 characters.");
            if (address != null && address.Trim().Length > 200) errors.Add("Address cannot exceed 200 characters.");
            if (phone != null && phone.Trim().Length > 20) errors.Add("Phone number cannot exceed 20 characters.");
            if (email != null && email.Trim().Length > 100) errors.Add("Email cannot exceed 100 characters.");
            if (logoPath != null && logoPath.Trim().Length > 100) errors.Add("Logo URL cannot exceed 100 characters.");
            if (errors.Count > 0)
                throw new ValidationException("Validation failed", errors);
        }

        private IQueryable<CompanyDto> ProjectDtos(IQueryable<Company> query) =>
            query.AsNoTracking().Select(c => new CompanyDto
            {
                Id = c.Id,
                Name = c.Name,
                Address = c.Address ?? string.Empty,
                Phone = c.Phone ?? string.Empty,
                Email = c.Email ?? string.Empty,
                LogoPath = c.LogoPath ?? string.Empty,
                IsActive = c.IsActive,
                CreatedAt = c.CreatedAt,
                DepartmentCount = _db.Departments.Count(d => d.CompanyId == c.Id && !d.IsDeleted),
                EmployeeCount = _db.Employees.Count(e => !e.IsDeleted && e.IsActive
                    && _db.Departments.Any(d => d.Id == e.DepartmentId && d.CompanyId == c.Id && !d.IsDeleted))
            });

        public async Task<List<CompanyDto>> GetAllAsync(CancellationToken ct = default)
        {
            return await ProjectDtos(_db.Companies.OrderBy(c => c.Name)).ToListAsync(ct);
        }

        public async Task<CompanyDto> GetIdAsync(int id, CancellationToken ct = default)
        {
            var dto = await ProjectDtos(_db.Companies.Where(c => c.Id == id)).FirstOrDefaultAsync(ct);
            if (dto == null)
                throw new NotFoundException("Company", id);
            return dto;
        }

        public async Task<CompanyDto> CreateAsync(CreateCompanyDto dto, CancellationToken ct = default)
        {
            ValidateCompanyFields(dto.Name, dto.Address, dto.Phone, dto.Email, dto.LogoPath);
            var company = new Company
            {
                Name = dto.Name.Trim(),
                Address = dto.Address?.Trim(),
                Phone = dto.Phone?.Trim(),
                Email = dto.Email?.Trim(),
                LogoPath = dto.LogoPath?.Trim(),
                IsActive = true
            };
            _db.Companies.Add(company);
            await _db.SaveChangesAsync(ct);
            return await GetIdAsync(company.Id, ct);
        }

        public async Task<CompanyDto> UpdateAsync(int id, UpdateCompanyDto dto, CancellationToken ct = default)
        {
            var company = await _db.Companies.FirstOrDefaultAsync(c => c.Id == id, ct);
            if (company == null)
                throw new NotFoundException("Company", id);

            ValidateCompanyFields(dto.Name, dto.Address, dto.Phone, dto.Email, dto.LogoPath);
            company.Name = dto.Name.Trim();
            company.Address = dto.Address?.Trim();
            company.Phone = dto.Phone?.Trim();
            company.Email = dto.Email?.Trim();
            company.LogoPath = dto.LogoPath?.Trim();
            company.IsActive = dto.IsActive;
            await _db.SaveChangesAsync(ct);
            return await GetIdAsync(company.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var company = await _db.Companies.FirstOrDefaultAsync(c => c.Id == id, ct);
            if (company == null)
                throw new NotFoundException("Company", id);

            var hasDepartments = await _db.Departments.AnyAsync(d => d.CompanyId == id && !d.IsDeleted, ct);
            if (hasDepartments)
                throw new ConflictException("Cannot delete company while departments are still assigned to it. Delete or reassign its departments first.");

            _db.Companies.Remove(company);
            await _db.SaveChangesAsync(ct);
        }
    }
}
