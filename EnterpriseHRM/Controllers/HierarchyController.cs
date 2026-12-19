using Application.Common;
using Application.DTOs.Hierarchy;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/hierarchy")]
    public class HierarchyController : ControllerBase
    {
        private readonly IHierarchyService _service;

        public HierarchyController(IHierarchyService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.HierarchyManage)]
        [HttpPut("employees/{id:int}/manager")]
        public async Task<IActionResult> AssignManager(int id, [FromBody] AssignManagerDto dto, CancellationToken ct)
        {
            await _service.AssignManagerAsync(id, dto.ManagerId, ct);
            return Ok(ApiResponse.OkNoData("Reporting manager updated"));
        }

        [RequirePermission(Permissions.HierarchyManage)]
        [HttpPost("bulk-assign")]
        public async Task<IActionResult> BulkAssign([FromBody] BulkAssignManagerDto dto, CancellationToken ct)
        {
            await _service.BulkAssignAsync(dto, ct);
            return Ok(ApiResponse.OkNoData("Managers assigned"));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("org-tree")]
        public async Task<IActionResult> GetOrgTree([FromQuery] int? rootId, CancellationToken ct)
        {
            var nodes = await _service.GetOrgTreeAsync(rootId, ct);
            return Ok(ApiResponse<List<OrgTreeNodeDto>>.Ok(nodes));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("{managerId:int}/direct-reports")]
        public async Task<IActionResult> GetDirectReports(int managerId, CancellationToken ct)
        {
            var items = await _service.GetDirectReportsAsync(managerId, ct);
            return Ok(ApiResponse<List<HierarchyReportItemDto>>.Ok(items));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("{managerId:int}/all-reports")]
        public async Task<IActionResult> GetAllReports(int managerId, CancellationToken ct)
        {
            var items = await _service.GetAllReportsAsync(managerId, ct);
            return Ok(ApiResponse<List<HierarchyReportItemDto>>.Ok(items));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("{employeeId:int}/managers")]
        public async Task<IActionResult> GetManagers(int employeeId, CancellationToken ct)
        {
            var chain = await _service.GetManagersAsync(employeeId, ct);
            return Ok(ApiResponse<List<ManagerChainItemDto>>.Ok(chain));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("is-manager")]
        public async Task<IActionResult> IsManager([FromQuery] int managerId, [FromQuery] int employeeId, CancellationToken ct)
        {
            var result = await _service.IsManagerOfAsync(managerId, employeeId, ct);
            return Ok(ApiResponse<bool>.Ok(result));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("privileges/{employeeId:int}")]
        public async Task<IActionResult> GetPrivileges(int employeeId, CancellationToken ct)
        {
            var priv = await _service.GetPrivilegeAsync(employeeId, ct);
            return Ok(ApiResponse<HierarchyPrivilegeDto>.Ok(priv));
        }

        [RequirePermission(Permissions.HierarchyManage)]
        [HttpPut("privileges/{employeeId:int}")]
        public async Task<IActionResult> SetPrivileges(int employeeId, [FromBody] UpdateHierarchyPrivilegeDto dto, CancellationToken ct)
        {
            var priv = await _service.SetPrivilegeAsync(employeeId, dto, ct);
            return Ok(ApiResponse<HierarchyPrivilegeDto>.Ok(priv, "Hierarchy privileges updated"));
        }
    }
}
