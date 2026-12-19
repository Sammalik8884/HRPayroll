using Application.Common;
using Application.DTOs.Loans;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/loans")]
    public class LoansController : ControllerBase
    {
        private readonly ILoanService _service;

        public LoansController(ILoanService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.LoansView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] LoanQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<LoanListDto>>.Ok(result));
        }

        [HttpGet("my")]
        public async Task<IActionResult> GetMyLoans(CancellationToken ct)
        {
            var result = await _service.GetMyLoansAsync(ct);
            return Ok(ApiResponse<List<LoanListDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LoansView)]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var result = await _service.GetByIdAsync(id, ct);
            return Ok(ApiResponse<LoanDetailDto>.Ok(result));
        }

        [RequirePermission(Permissions.LoansView)]
        [HttpGet("/api/employees/{employeeId:int}/loans")]
        public async Task<IActionResult> GetByEmployee(int employeeId, CancellationToken ct)
        {
            var result = await _service.GetByEmployeeAsync(employeeId, ct);
            return Ok(ApiResponse<List<LoanListDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LoansManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateLoanDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<LoanDetailDto>.Ok(created, "Loan issued."));
        }

        [RequirePermission(Permissions.LoansManage)]
        [HttpPost("{id:int}/pay-installment")]
        public async Task<IActionResult> PayInstallment(int id, CancellationToken ct)
        {
            var updated = await _service.PayNextInstallmentAsync(id, ct);
            return Ok(ApiResponse<LoanDetailDto>.Ok(updated, "Installment paid."));
        }

        [RequirePermission(Permissions.LoansManage)]
        [HttpPost("{id:int}/early-close")]
        public async Task<IActionResult> EarlyClose(int id, [FromBody] EarlyCloseLoanDto? dto, CancellationToken ct)
        {
            var updated = await _service.EarlyCloseAsync(id, dto, ct);
            return Ok(ApiResponse<LoanDetailDto>.Ok(updated, "Loan closed early."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/advances")]
    public class AdvancesController : ControllerBase
    {
        private readonly IAdvanceService _service;

        public AdvancesController(IAdvanceService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] AdvanceQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<AdvanceDto>>.Ok(result));
        }

        [RequirePermission(Permissions.AdvancesRequest)]
        [HttpGet("my")]
        public async Task<IActionResult> GetMy([FromQuery] AdvanceQuery query, CancellationToken ct)
        {
            var result = await _service.GetMyAdvancesAsync(query, ct);
            return Ok(ApiResponse<PagedResult<AdvanceDto>>.Ok(result));
        }

        [RequirePermission(Permissions.AdvancesApprove)]
        [HttpGet("pending-approvals")]
        public async Task<IActionResult> GetPendingApprovals([FromQuery] AdvanceQuery query, CancellationToken ct)
        {
            var result = await _service.GetPendingApprovalsAsync(query, ct);
            return Ok(ApiResponse<PagedResult<AdvanceDto>>.Ok(result));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("/api/employees/{employeeId:int}/advances")]
        public async Task<IActionResult> GetByEmployee(int employeeId, CancellationToken ct)
        {
            var result = await _service.GetByEmployeeAsync(employeeId, ct);
            return Ok(ApiResponse<List<AdvanceDto>>.Ok(result));
        }

        [RequirePermission(Permissions.AdvancesRequest)]
        [HttpPost]
        public async Task<IActionResult> RequestAdvance([FromBody] RequestAdvanceDto dto, CancellationToken ct)
        {
            var created = await _service.RequestAsync(dto, ct);
            return Ok(ApiResponse<AdvanceDto>.Ok(created, "Advance request submitted."));
        }

        [RequirePermission(Permissions.AdvancesApprove)]
        [HttpPost("{id:int}/approve")]
        public async Task<IActionResult> Approve(int id, CancellationToken ct)
        {
            var updated = await _service.ApproveAsync(id, ct);
            return Ok(ApiResponse<AdvanceDto>.Ok(updated, "Advance request approved."));
        }

        [RequirePermission(Permissions.AdvancesApprove)]
        [HttpPost("{id:int}/reject")]
        public async Task<IActionResult> Reject(int id, [FromBody] AdvanceActionDto? dto, CancellationToken ct)
        {
            var updated = await _service.RejectAsync(id, dto ?? new AdvanceActionDto(), ct);
            return Ok(ApiResponse<AdvanceDto>.Ok(updated, "Advance request rejected."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/advance-rules")]
    public class AdvanceRulesController : ControllerBase
    {
        private readonly IAdvanceRuleService _service;

        public AdvanceRulesController(IAdvanceRuleService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var list = await _service.GetAllAsync(ct);
            return Ok(ApiResponse<List<AdvanceRuleDto>>.Ok(list));
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveAdvanceRuleDto dto, CancellationToken ct)
        {
            var created = await _service.SaveAsync(dto, null, ct);
            return Ok(ApiResponse<AdvanceRuleDto>.Ok(created, "Advance rule created."));
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveAdvanceRuleDto dto, CancellationToken ct)
        {
            var updated = await _service.SaveAsync(dto, id, ct);
            return Ok(ApiResponse<AdvanceRuleDto>.Ok(updated, "Advance rule updated."));
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Advance rule deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/grade-advances")]
    public class GradeAdvancesController : ControllerBase
    {
        private readonly IGradeAdvanceService _service;

        public GradeAdvancesController(IGradeAdvanceService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? gradeId, CancellationToken ct)
        {
            var list = await _service.GetAllAsync(gradeId, ct);
            return Ok(ApiResponse<List<GradeAdvanceDto>>.Ok(list));
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveGradeAdvanceDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<GradeAdvanceDto>.Ok(created, "Grade advance cap saved."));
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveGradeAdvanceDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<GradeAdvanceDto>.Ok(updated, "Grade advance cap updated."));
        }

        [RequirePermission(Permissions.AdvancesManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Grade advance cap deleted."));
        }
    }
}
