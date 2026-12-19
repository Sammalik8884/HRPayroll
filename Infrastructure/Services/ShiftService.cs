
using Application.DTOs.Shift;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;

namespace Infrastructure.Services
{
    public class ShiftService : IShiftService
    {
        private readonly IUnitOfWork _unitOfork;
        public ShiftService(IUnitOfWork unitOfWork)
        {
            _unitOfork = unitOfWork;
        }

        private static ShiftDto MapToDto(Shift s) => new ShiftDto
        {
            Id               = s.Id,
            Name             = s.Name,
            StartTime        = s.StartTime,
            EndTime          = s.EndTime,
            GraceMinutes     = s.GraceMinutes,
            LateAfterMinutes = s.LateAfterMinutes,
            HalfDayMinutes   = s.HalfDayMinutes,
            StandardHours    = s.StandardHours,
            IsActive         = s.IsActive,
        };

        public async Task<List<ShiftDto>> GetAllAsync(CancellationToken ct = default)
        {
            var shifts = await _unitOfork.Repository<Shift>().GetAllAsync(ct);
            return shifts.Select(MapToDto).ToList();
        }

        public async Task<ShiftDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var shift = await _unitOfork.Repository<Shift>().GetIdAsync(id, ct);
            if (shift == null)
                throw new NotFoundException("Shift", id);

            return MapToDto(shift);
        }

        public async Task<ShiftDto> CreateAsync(CreateShiftDto dto, CancellationToken ct = default)
        {
            var shift = new Shift
            {
                Name             = dto.Name,
                StartTime        = dto.StartTime,
                EndTime          = dto.EndTime,
                GraceMinutes     = dto.GraceMinutes,
                LateAfterMinutes = dto.LateAfterMinutes,
                HalfDayMinutes   = dto.HalfDayMinutes,
                StandardHours    = dto.StandardHours,
                IsActive         = true,   // new shifts are active by default
            };
            await _unitOfork.Repository<Shift>().AddAsync(shift, ct);
            await _unitOfork.CommitAsync(ct);
            return MapToDto(shift);
        }

        public async Task<ShiftDto> UpdateAsync(int id, UpdateShiftDto dto, CancellationToken ct = default)
        {
            var shift = await _unitOfork.Repository<Shift>().GetIdAsync(id, ct);
            if (shift == null)
                throw new NotFoundException("Shift", id);

            shift.Name             = dto.Name;
            shift.StartTime        = dto.StartTime;
            shift.EndTime          = dto.EndTime;
            shift.GraceMinutes     = dto.GraceMinutes;
            shift.LateAfterMinutes = dto.LateAfterMinutes;
            shift.HalfDayMinutes   = dto.HalfDayMinutes;
            shift.StandardHours    = dto.StandardHours;
            shift.IsActive         = dto.IsActive;

            _unitOfork.Repository<Shift>().Update(shift);
            await _unitOfork.CommitAsync(ct);
            return MapToDto(shift);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var shift = await _unitOfork.Repository<Shift>().GetIdAsync(id, ct);
            if (shift == null)
                throw new NotFoundException("Shift", id);

            _unitOfork.Repository<Shift>().Delete(shift);
            await _unitOfork.CommitAsync(ct);
        }
    }
}
