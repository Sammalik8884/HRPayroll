

using Application.DTOs.Section;

namespace Application.Interfaces
{
    public interface ISectionService
    {
        public Task<List<SectionDto>> GetAllAsync(CancellationToken ct = default);
        public Task<SectionDto> GetByIdAsync(int id, CancellationToken ct = default);
        public Task<SectionDto> CreateAsync(CreateSectionDto CreateSectionDto, CancellationToken ct = default);
        public Task<SectionDto> UpdateAsync(int id, UpdateSectionDto UpdateSectionDto, CancellationToken ct = default);
        public Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
