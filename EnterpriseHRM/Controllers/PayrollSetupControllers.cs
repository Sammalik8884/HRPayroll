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
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/allowances")]
    public class AllowancesController : ControllerBase
    {
        private readonly IPayrollComponentService _service;
        public AllowancesController(IPayrollComponentService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] ComponentQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<PayrollComponentDto>>.Ok(await _service.GetAllowancesAsync(query, ct)));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.GetAllowanceAsync(id, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SavePayrollComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.CreateAllowanceAsync(dto, ct), "Allowance created."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SavePayrollComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.UpdateAllowanceAsync(id, dto, ct), "Allowance updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAllowanceAsync(id, ct);
            return Ok(ApiResponse.Ok("Allowance deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/deductions")]
    public class DeductionsController : ControllerBase
    {
        private readonly IPayrollComponentService _service;
        public DeductionsController(IPayrollComponentService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] ComponentQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<PayrollComponentDto>>.Ok(await _service.GetDeductionsAsync(query, ct)));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.GetDeductionAsync(id, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SavePayrollComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.CreateDeductionAsync(dto, ct), "Deduction created."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SavePayrollComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.UpdateDeductionAsync(id, dto, ct), "Deduction updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteDeductionAsync(id, ct);
            return Ok(ApiResponse.Ok("Deduction deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/funds")]
    public class FundsController : ControllerBase
    {
        private readonly IPayrollComponentService _service;
        public FundsController(IPayrollComponentService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] ComponentQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<PayrollComponentDto>>.Ok(await _service.GetFundsAsync(query, ct)));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.GetFundAsync(id, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SavePayrollComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.CreateFundAsync(dto, ct), "Fund created."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SavePayrollComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollComponentDto>.Ok(await _service.UpdateFundAsync(id, dto, ct), "Fund updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteFundAsync(id, ct);
            return Ok(ApiResponse.Ok("Fund deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/overtime-rules")]
    public class OvertimeRulesController : ControllerBase
    {
        private readonly IOvertimeRuleService _service;
        public OvertimeRulesController(IOvertimeRuleService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? gradeId, CancellationToken ct) =>
            Ok(ApiResponse<List<OvertimeRuleDto>>.Ok(await _service.GetAllAsync(gradeId, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveOvertimeRuleDto dto, CancellationToken ct) =>
            Ok(ApiResponse<OvertimeRuleDto>.Ok(await _service.CreateAsync(dto, ct), "Overtime rule saved."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveOvertimeRuleDto dto, CancellationToken ct) =>
            Ok(ApiResponse<OvertimeRuleDto>.Ok(await _service.UpdateAsync(id, dto, ct), "Overtime rule updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Overtime rule deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/grade-allowances")]
    public class GradeAllowancesController : ControllerBase
    {
        private readonly IGradePayrollSetupService _service;
        public GradeAllowancesController(IGradePayrollSetupService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? gradeId, CancellationToken ct) =>
            Ok(ApiResponse<List<GradeComponentDto>>.Ok(await _service.GetGradeAllowancesAsync(gradeId, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveGradeComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<GradeComponentDto>.Ok(await _service.CreateGradeAllowanceAsync(dto, ct), "Grade allowance added."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveGradeComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<GradeComponentDto>.Ok(await _service.UpdateGradeAllowanceAsync(id, dto, ct), "Grade allowance updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteGradeAllowanceAsync(id, ct);
            return Ok(ApiResponse.Ok("Grade allowance removed."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/grade-deductions")]
    public class GradeDeductionsController : ControllerBase
    {
        private readonly IGradePayrollSetupService _service;
        public GradeDeductionsController(IGradePayrollSetupService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? gradeId, CancellationToken ct) =>
            Ok(ApiResponse<List<GradeComponentDto>>.Ok(await _service.GetGradeDeductionsAsync(gradeId, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveGradeComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<GradeComponentDto>.Ok(await _service.CreateGradeDeductionAsync(dto, ct), "Grade deduction added."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveGradeComponentDto dto, CancellationToken ct) =>
            Ok(ApiResponse<GradeComponentDto>.Ok(await _service.UpdateGradeDeductionAsync(id, dto, ct), "Grade deduction updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteGradeDeductionAsync(id, ct);
            return Ok(ApiResponse.Ok("Grade deduction removed."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.PayrollSetupManage)]
    [Route("api/grade-funds")]
    public class GradeFundsController : ControllerBase
    {
        private readonly IGradePayrollSetupService _service;
        public GradeFundsController(IGradePayrollSetupService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? gradeId, CancellationToken ct) =>
            Ok(ApiResponse<List<GradeFundDto>>.Ok(await _service.GetGradeFundsAsync(gradeId, ct)));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveGradeFundDto dto, CancellationToken ct) =>
            Ok(ApiResponse<GradeFundDto>.Ok(await _service.CreateGradeFundAsync(dto, ct), "Grade fund added."));

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveGradeFundDto dto, CancellationToken ct) =>
            Ok(ApiResponse<GradeFundDto>.Ok(await _service.UpdateGradeFundAsync(id, dto, ct), "Grade fund updated."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteGradeFundAsync(id, ct);
            return Ok(ApiResponse.Ok("Grade fund removed."));
        }
    }
}
