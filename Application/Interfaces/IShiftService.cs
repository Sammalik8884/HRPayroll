using Application.DTOs.Shift;

namespace Application.Interfaces
{
    public interface IShiftService
    {
        public Task<List<ShiftDto>> GetAllAsync(CancellationToken ct = default);
        public Task<ShiftDto> GetByIdAsync(int id, CancellationToken ct = default);
        public Task<ShiftDto> CreateAsync(CreateShiftDto shiftCreateDto, CancellationToken ct = default);
        public Task<ShiftDto> UpdateAsync(int id, UpdateShiftDto shiftUpdateDto, CancellationToken ct = default);
        public Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
