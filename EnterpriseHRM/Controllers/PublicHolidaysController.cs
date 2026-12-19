using Application.Common;
using Application.DTOs.MasterData;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/public-holidays")]
    public class PublicHolidaysController : ControllerBase
    {
        private readonly IPublicHolidayService _service;

        public PublicHolidaysController(IPublicHolidayService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] PublicHolidayQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<PublicHolidayDto>>.Ok(result));
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var item = await _service.GetByIdAsync(id, ct);
            return Ok(ApiResponse<PublicHolidayDto>.Ok(item));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePublicHolidayDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<PublicHolidayDto>.Ok(created));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdatePublicHolidayDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<PublicHolidayDto>.Ok(updated));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.OkNoData("Public holiday deleted"));
        }
    }
}
