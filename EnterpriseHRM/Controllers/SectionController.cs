using Application.Common;
using Application.DTOs.Section;
using Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Diagnostics.Contracts;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/sections")]
    public class SectionController : ControllerBase
    {
        private readonly ISectionService _sectionService;
        public SectionController(ISectionService sectionService)
        {
            _sectionService = sectionService;
        }
        [HttpGet]
        public async Task<IActionResult> GetAllSections()
        {
            var sections = await _sectionService.GetAllAsync();
            return Ok(ApiResponse<List<SectionDto>>.Ok(sections ?? new List<SectionDto>()));
        }
        [HttpGet("{id}")]
        public async Task<IActionResult> GetSectionById(int id)
        {
            var section = await _sectionService.GetByIdAsync(id);
            if (section == null)
            {
                return NotFound();
            }
            return Ok(ApiResponse<SectionDto>.Ok(section));
        }

        [HttpPost]
        public async Task<IActionResult> CreateSection([FromBody] CreateSectionDto sectionDto)
        {
            var createdSection = await _sectionService.CreateAsync(sectionDto);
            return CreatedAtAction(nameof(GetAllSections), new { id = createdSection.Id }, ApiResponse<SectionDto>.Ok(createdSection));
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateSection(int id, [FromBody] UpdateSectionDto sectionDto)
        {
            var updatedSection = await _sectionService.UpdateAsync(id, sectionDto);
            if (updatedSection == null)
            {
                return NotFound();
            }
            return Ok(ApiResponse<SectionDto>.Ok(updatedSection));
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {

            try
            {
                await _sectionService.DeleteAsync(id);
               return Ok(ApiResponse.OkNoData("Section deleted successfully.")); 
            }
            catch (Exception ex)
            {
                return Ok(ApiResponse.Fail(ex.Message));
            }
        }


    }
}
