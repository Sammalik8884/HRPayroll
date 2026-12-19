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
    [Route("api/geo-locations")]
    public class GeoLocationsController : ControllerBase
    {
        private readonly IGeoLocationService _service;

        public GeoLocationsController(IGeoLocationService service)
        {
            _service = service;
        }

        [HttpGet("tree")]
        public async Task<IActionResult> GetTree(CancellationToken ct)
        {
            var tree = await _service.GetTreeAsync(ct);
            return Ok(ApiResponse<List<GeoNodeDto>>.Ok(tree));
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var item = await _service.GetByIdAsync(id, ct);
            return Ok(ApiResponse<GeoLocationDto>.Ok(item));
        }

        [HttpGet("{id:int}/children")]
        public async Task<IActionResult> GetChildren(int id, CancellationToken ct)
        {
            var items = await _service.GetChildrenAsync(id, ct);
            return Ok(ApiResponse<List<GeoLocationDto>>.Ok(items));
        }

        [HttpGet("{id:int}/descendants")]
        public async Task<IActionResult> GetDescendants(int id, CancellationToken ct)
        {
            var items = await _service.GetDescendantsAsync(id, ct);
            return Ok(ApiResponse<List<GeoNodeDto>>.Ok(items));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateGeoLocationDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<GeoLocationDto>.Ok(created));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateGeoLocationDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<GeoLocationDto>.Ok(updated));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.OkNoData("Geo-location deleted"));
        }
    }
}
