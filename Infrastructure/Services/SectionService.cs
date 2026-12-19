
using Application.DTOs.Section;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;

namespace Infrastructure.Services
{
    public class SectionService : ISectionService
    {
        private readonly IUnitOfWork _unitOFwork;
        public SectionService(IUnitOfWork unitOfwork)
        {
            _unitOFwork = unitOfwork;
        }

        // ── helper: fetch department name safely ──────────────────────────
        private async Task<string> GetDeptName(int departmentId, CancellationToken ct)
        {
            var dept = await _unitOFwork.Repository<Department>().GetIdAsync(departmentId, ct);
            return dept?.Name ?? string.Empty;
        }

        public async Task<List<SectionDto>> GetAllAsync(CancellationToken ct = default)
        {
            var sections = await _unitOFwork.Repository<Section>().GetAllAsync(ct);
            var result = new List<SectionDto>();
            foreach (var s in sections)
            {
                var deptName = await GetDeptName(s.DepartmentId, ct);
                result.Add(new SectionDto
                {
                    Id             = s.Id,
                    Name           = s.Name,
                    Description    = s.Description,
                    IsActive       = s.IsActive,
                    DepartmentId   = s.DepartmentId,
                    DepartmentName = deptName,
                });
            }
            return result;
        }

        public async Task<SectionDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var section = await _unitOFwork.Repository<Section>().GetIdAsync(id, ct);
            if (section == null)
                throw new NotFoundException(nameof(Section), id);

            var deptName = await GetDeptName(section.DepartmentId, ct);
            return new SectionDto
            {
                Id             = section.Id,
                Name           = section.Name,
                Description    = section.Description,
                IsActive       = section.IsActive,
                DepartmentId   = section.DepartmentId,
                DepartmentName = deptName,
            };
        }

        public async Task<SectionDto> CreateAsync(CreateSectionDto createSectionDto, CancellationToken ct = default)
        {
            // Validate department exists
            var dept = await _unitOFwork.Repository<Department>().GetIdAsync(createSectionDto.DepartmentId, ct);
            if (dept == null)
                throw new NotFoundException(nameof(Department), createSectionDto.DepartmentId);

            var section = new Section
            {
                Name         = createSectionDto.Name,
                Description  = createSectionDto.Description,
                IsActive     = createSectionDto.IsActive,
                DepartmentId = createSectionDto.DepartmentId,
            };
            await _unitOFwork.Repository<Section>().AddAsync(section, ct);
            await _unitOFwork.CommitAsync(ct);

            return new SectionDto
            {
                Id             = section.Id,
                Name           = section.Name,
                Description    = section.Description,
                IsActive       = section.IsActive,
                DepartmentId   = section.DepartmentId,
                DepartmentName = dept.Name,   // already loaded — no extra query needed
            };
        }

        public async Task<SectionDto> UpdateAsync(int id, UpdateSectionDto updateSectionDto, CancellationToken ct = default)
        {
            var section = await _unitOFwork.Repository<Section>().GetIdAsync(id, ct);
            if (section == null)
                throw new NotFoundException(nameof(Section), id);

            // Validate new department exists
            var dept = await _unitOFwork.Repository<Department>().GetIdAsync(updateSectionDto.DepartmentId, ct);
            if (dept == null)
                throw new NotFoundException(nameof(Department), updateSectionDto.DepartmentId);

            section.Name         = updateSectionDto.Name;
            section.Description  = updateSectionDto.Description;
            section.IsActive     = updateSectionDto.IsActive;
            section.DepartmentId = updateSectionDto.DepartmentId;

            _unitOFwork.Repository<Section>().Update(section);
            await _unitOFwork.CommitAsync(ct);

            return new SectionDto
            {
                Id             = section.Id,
                Name           = section.Name,
                Description    = section.Description,
                IsActive       = section.IsActive,
                DepartmentId   = section.DepartmentId,
                DepartmentName = dept.Name,
            };
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var section = await _unitOFwork.Repository<Section>().GetIdAsync(id, ct);
            if (section == null)
                throw new NotFoundException(nameof(Section), id);

            _unitOFwork.Repository<Section>().Delete(section);
            await _unitOFwork.CommitAsync(ct);
        }
    }
}
