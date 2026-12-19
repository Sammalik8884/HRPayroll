using Application.Common;
using Application.DTOs.Shift;
using Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/shifts")]
    
    public class ShiftController : ControllerBase
    {
        private readonly IShiftService _shiftService;
        public ShiftController(IShiftService shiftService)
        {
            _shiftService = shiftService;
        }
        [HttpGet]
        public async Task<IActionResult> GetAllShifts()
        {
            var shifts = await _shiftService.GetAllAsync();
            return Ok(ApiResponse<List<ShiftDto>>.Ok(shifts ?? new List<ShiftDto>()));
        }
        [HttpGet("{id}")]
        public async Task<IActionResult> GetShiftById(int id)
        {
            var shift = await _shiftService.GetByIdAsync(id);
            if (shift == null)
            {
                return NotFound();
            }
            return Ok(ApiResponse<ShiftDto>.Ok(shift));
        }
        [HttpPost]
        public async Task<IActionResult> CreateShift([FromBody] CreateShiftDto shiftDto)
        {
            var createdShift = await _shiftService.CreateAsync(shiftDto);
            return CreatedAtAction(nameof(GetShiftById), new { id = createdShift.Id }, ApiResponse<ShiftDto>.Ok(createdShift));
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateShift(int id, [FromBody] UpdateShiftDto shiftDto)
        {
            var updatedShift = await _shiftService.UpdateAsync(id, shiftDto);
            if (updatedShift == null)
            {
                return NotFound();
            }
            return Ok(ApiResponse<ShiftDto>.Ok(updatedShift));
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteShift(int id)
        {
            try
            {
                await _shiftService.DeleteAsync(id);
                return Ok(ApiResponse.OkNoData("Shift deleted successfully."));
            }
            catch (Exception ex) {
             return Ok(ApiResponse.Fail("Error deleting shift: " + ex.Message));


            }
        }

    }
}
