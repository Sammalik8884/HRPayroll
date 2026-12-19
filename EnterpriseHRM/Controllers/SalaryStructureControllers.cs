using Application.Common;
using Application.DTOs.Payroll;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/employees/{employeeId:int}")]
    public class EmployeePayrollStructureController : ControllerBase
    {
        private readonly ISalaryStructureService _service;
        public EmployeePayrollStructureController(ISalaryStructureService service) => _service = service;

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpGet("allowance-overrides")]
        public async Task<IActionResult> GetAllowanceOverrides(int employeeId, CancellationToken ct) =>
            Ok(ApiResponse<List<EmployeeComponentOverrideDto>>.Ok(await _service.GetAllowanceOverridesAsync(employeeId, ct)));

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpPost("allowance-overrides")]
        public async Task<IActionResult> UpsertAllowanceOverride(int employeeId, [FromBody] UpsertEmployeeAllowanceOverrideDto dto, CancellationToken ct) =>
            Ok(ApiResponse<EmployeeComponentOverrideDto>.Ok(await _service.UpsertAllowanceOverrideAsync(employeeId, dto, ct), "Allowance override saved."));

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpDelete("allowance-overrides/{componentId:int}")]
        public async Task<IActionResult> DeleteAllowanceOverride(int employeeId, int componentId, CancellationToken ct)
        {
            await _service.DeleteAllowanceOverrideAsync(employeeId, componentId, ct);
            return Ok(ApiResponse.Ok("Reverted allowance to grade default."));
        }

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpGet("deduction-overrides")]
        public async Task<IActionResult> GetDeductionOverrides(int employeeId, CancellationToken ct) =>
            Ok(ApiResponse<List<EmployeeComponentOverrideDto>>.Ok(await _service.GetDeductionOverridesAsync(employeeId, ct)));

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpPost("deduction-overrides")]
        public async Task<IActionResult> UpsertDeductionOverride(int employeeId, [FromBody] UpsertEmployeeDeductionOverrideDto dto, CancellationToken ct) =>
            Ok(ApiResponse<EmployeeComponentOverrideDto>.Ok(await _service.UpsertDeductionOverrideAsync(employeeId, dto, ct), "Deduction override saved."));

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpDelete("deduction-overrides/{componentId:int}")]
        public async Task<IActionResult> DeleteDeductionOverride(int employeeId, int componentId, CancellationToken ct)
        {
            await _service.DeleteDeductionOverrideAsync(employeeId, componentId, ct);
            return Ok(ApiResponse.Ok("Reverted deduction to grade default."));
        }

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpGet("fund-overrides")]
        public async Task<IActionResult> GetFundOverrides(int employeeId, CancellationToken ct) =>
            Ok(ApiResponse<List<EmployeeFundOverrideDto>>.Ok(await _service.GetFundOverridesAsync(employeeId, ct)));

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpPost("fund-overrides")]
        public async Task<IActionResult> UpsertFundOverride(int employeeId, [FromBody] UpsertEmployeeFundOverrideDto dto, CancellationToken ct) =>
            Ok(ApiResponse<EmployeeFundOverrideDto>.Ok(await _service.UpsertFundOverrideAsync(employeeId, dto, ct), "Fund override saved."));

        [RequirePermission(Permissions.PayrollSetupManage)]
        [HttpDelete("fund-overrides/{componentId:int}")]
        public async Task<IActionResult> DeleteFundOverride(int employeeId, int componentId, CancellationToken ct)
        {
            await _service.DeleteFundOverrideAsync(employeeId, componentId, ct);
            return Ok(ApiResponse.Ok("Reverted fund to grade default."));
        }

        [RequirePermission(Permissions.PayrollView)]
        [HttpGet("salary-structure")]
        public async Task<IActionResult> GetSalaryStructure(
            int employeeId,
            [FromQuery] int? year,
            [FromQuery] int? month,
            CancellationToken ct)
        {
            var now = DateTime.UtcNow;
            var res = await _service.GetSalaryStructureAsync(employeeId, year ?? now.Year, month ?? now.Month, ct);
            return Ok(ApiResponse<SalaryStructureDto>.Ok(res));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/month-allowances")]
    public class MonthAllowancesController : ControllerBase
    {
        private readonly ISalaryStructureService _service;
        public MonthAllowancesController(ISalaryStructureService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] MonthComponentQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<MonthAdditionDto>>.Ok(await _service.GetMonthAllowancesAsync(query, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateMonthAdditionDto dto, CancellationToken ct) =>
            Ok(ApiResponse<MonthAdditionDto>.Ok(await _service.CreateMonthAllowanceAsync(dto, ct), "Monthly allowance addition recorded."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteMonthAllowanceAsync(id, ct);
            return Ok(ApiResponse.Ok("Monthly allowance addition deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/month-deductions")]
    public class MonthDeductionsController : ControllerBase
    {
        private readonly ISalaryStructureService _service;
        public MonthDeductionsController(ISalaryStructureService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] MonthComponentQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<MonthAdditionDto>>.Ok(await _service.GetMonthDeductionsAsync(query, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateMonthAdditionDto dto, CancellationToken ct) =>
            Ok(ApiResponse<MonthAdditionDto>.Ok(await _service.CreateMonthDeductionAsync(dto, ct), "Monthly deduction addition recorded."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteMonthDeductionAsync(id, ct);
            return Ok(ApiResponse.Ok("Monthly deduction addition deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/month-funds")]
    public class MonthFundsController : ControllerBase
    {
        private readonly ISalaryStructureService _service;
        public MonthFundsController(ISalaryStructureService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] MonthComponentQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<MonthAdditionDto>>.Ok(await _service.GetMonthFundsAsync(query, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateMonthAdditionDto dto, CancellationToken ct) =>
            Ok(ApiResponse<MonthAdditionDto>.Ok(await _service.CreateMonthFundAsync(dto, ct), "Monthly fund addition recorded."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteMonthFundAsync(id, ct);
            return Ok(ApiResponse.Ok("Monthly fund addition deleted."));
        }
    }
}
