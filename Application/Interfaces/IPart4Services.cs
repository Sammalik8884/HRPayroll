using Application.Common;
using Application.DTOs.Payroll;
using Application.Payroll;

namespace Application.Interfaces
{
    public interface IPayrollCalculationService
    {
        IReadOnlyList<IPayrollHandler> Handlers { get; }
        PayrollContext Calculate(PayrollContext ctx);
    }

    public interface IPayrollComponentService
    {
        Task<PagedResult<PayrollComponentDto>> GetAllowancesAsync(ComponentQuery query, CancellationToken ct = default);
        Task<PayrollComponentDto> GetAllowanceAsync(int id, CancellationToken ct = default);
        Task<PayrollComponentDto> CreateAllowanceAsync(SavePayrollComponentDto dto, CancellationToken ct = default);
        Task<PayrollComponentDto> UpdateAllowanceAsync(int id, SavePayrollComponentDto dto, CancellationToken ct = default);
        Task DeleteAllowanceAsync(int id, CancellationToken ct = default);

        Task<PagedResult<PayrollComponentDto>> GetDeductionsAsync(ComponentQuery query, CancellationToken ct = default);
        Task<PayrollComponentDto> GetDeductionAsync(int id, CancellationToken ct = default);
        Task<PayrollComponentDto> CreateDeductionAsync(SavePayrollComponentDto dto, CancellationToken ct = default);
        Task<PayrollComponentDto> UpdateDeductionAsync(int id, SavePayrollComponentDto dto, CancellationToken ct = default);
        Task DeleteDeductionAsync(int id, CancellationToken ct = default);

        Task<PagedResult<PayrollComponentDto>> GetFundsAsync(ComponentQuery query, CancellationToken ct = default);
        Task<PayrollComponentDto> GetFundAsync(int id, CancellationToken ct = default);
        Task<PayrollComponentDto> CreateFundAsync(SavePayrollComponentDto dto, CancellationToken ct = default);
        Task<PayrollComponentDto> UpdateFundAsync(int id, SavePayrollComponentDto dto, CancellationToken ct = default);
        Task DeleteFundAsync(int id, CancellationToken ct = default);
    }

    public interface IOvertimeRuleService
    {
        Task<List<OvertimeRuleDto>> GetAllAsync(int? gradeId, CancellationToken ct = default);
        Task<OvertimeRuleDto> CreateAsync(SaveOvertimeRuleDto dto, CancellationToken ct = default);
        Task<OvertimeRuleDto> UpdateAsync(int id, SaveOvertimeRuleDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IGradePayrollSetupService
    {
        Task<List<GradeComponentDto>> GetGradeAllowancesAsync(int? gradeId, CancellationToken ct = default);
        Task<GradeComponentDto> CreateGradeAllowanceAsync(SaveGradeComponentDto dto, CancellationToken ct = default);
        Task<GradeComponentDto> UpdateGradeAllowanceAsync(int id, SaveGradeComponentDto dto, CancellationToken ct = default);
        Task DeleteGradeAllowanceAsync(int id, CancellationToken ct = default);

        Task<List<GradeComponentDto>> GetGradeDeductionsAsync(int? gradeId, CancellationToken ct = default);
        Task<GradeComponentDto> CreateGradeDeductionAsync(SaveGradeComponentDto dto, CancellationToken ct = default);
        Task<GradeComponentDto> UpdateGradeDeductionAsync(int id, SaveGradeComponentDto dto, CancellationToken ct = default);
        Task DeleteGradeDeductionAsync(int id, CancellationToken ct = default);

        Task<List<GradeFundDto>> GetGradeFundsAsync(int? gradeId, CancellationToken ct = default);
        Task<GradeFundDto> CreateGradeFundAsync(SaveGradeFundDto dto, CancellationToken ct = default);
        Task<GradeFundDto> UpdateGradeFundAsync(int id, SaveGradeFundDto dto, CancellationToken ct = default);
        Task DeleteGradeFundAsync(int id, CancellationToken ct = default);
    }

    public interface ISalaryStructureService
    {
        Task<List<EmployeeComponentOverrideDto>> GetAllowanceOverridesAsync(int employeeId, CancellationToken ct = default);
        Task<EmployeeComponentOverrideDto> UpsertAllowanceOverrideAsync(int employeeId, UpsertEmployeeAllowanceOverrideDto dto, CancellationToken ct = default);
        Task DeleteAllowanceOverrideAsync(int employeeId, int componentId, CancellationToken ct = default);

        Task<List<EmployeeComponentOverrideDto>> GetDeductionOverridesAsync(int employeeId, CancellationToken ct = default);
        Task<EmployeeComponentOverrideDto> UpsertDeductionOverrideAsync(int employeeId, UpsertEmployeeDeductionOverrideDto dto, CancellationToken ct = default);
        Task DeleteDeductionOverrideAsync(int employeeId, int componentId, CancellationToken ct = default);

        Task<List<EmployeeFundOverrideDto>> GetFundOverridesAsync(int employeeId, CancellationToken ct = default);
        Task<EmployeeFundOverrideDto> UpsertFundOverrideAsync(int employeeId, UpsertEmployeeFundOverrideDto dto, CancellationToken ct = default);
        Task DeleteFundOverrideAsync(int employeeId, int componentId, CancellationToken ct = default);

        Task<PagedResult<MonthAdditionDto>> GetMonthAllowancesAsync(MonthComponentQuery query, CancellationToken ct = default);
        Task<MonthAdditionDto> CreateMonthAllowanceAsync(CreateMonthAdditionDto dto, CancellationToken ct = default);
        Task DeleteMonthAllowanceAsync(int id, CancellationToken ct = default);

        Task<PagedResult<MonthAdditionDto>> GetMonthDeductionsAsync(MonthComponentQuery query, CancellationToken ct = default);
        Task<MonthAdditionDto> CreateMonthDeductionAsync(CreateMonthAdditionDto dto, CancellationToken ct = default);
        Task DeleteMonthDeductionAsync(int id, CancellationToken ct = default);

        Task<PagedResult<MonthAdditionDto>> GetMonthFundsAsync(MonthComponentQuery query, CancellationToken ct = default);
        Task<MonthAdditionDto> CreateMonthFundAsync(CreateMonthAdditionDto dto, CancellationToken ct = default);
        Task DeleteMonthFundAsync(int id, CancellationToken ct = default);

        Task<SalaryStructureDto> GetSalaryStructureAsync(int employeeId, int year, int month, CancellationToken ct = default);
    }

    public interface IPayrollRunService
    {
        Task<PagedResult<PayrollRunDto>> GetPagedAsync(PayrollRunQuery query, CancellationToken ct = default);
        Task<PayrollRunDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<PagedResult<PayrollDetailRowDto>> GetDetailsPagedAsync(int runId, PayrollRunDetailsQuery query, CancellationToken ct = default);
        Task<PayrollRunDto> CreateProvisionalAsync(CreatePayrollRunDto dto, CancellationToken ct = default);
        Task<PayrollRunDto> FinalizeAsync(int id, CancellationToken ct = default);
        Task DeleteProvisionalAsync(int id, CancellationToken ct = default);
        Task<PayslipDto> SimulateAsync(SimulatePayrollDto dto, CancellationToken ct = default);
    }

    public interface IPayslipService
    {
        Task<PayslipDto> GetPayslipAsync(int detailId, CancellationToken ct = default);
        Task<List<MyPayslipItemDto>> GetMyPayslipsAsync(int? year, CancellationToken ct = default);
        Task<(byte[] Bytes, string FileName)> DownloadPdfAsync(int detailId, CancellationToken ct = default);
        Task<(byte[] Bytes, string FileName)> DownloadRunZipAsync(int runId, CancellationToken ct = default);
    }

    public interface IPdfService
    {
        byte[] GeneratePayslipPdf(PayslipDto payslip);
        byte[] GenerateSettlementLetterPdf(SettlementDto settlement, string companyName, string? companyAddress);
    }

    public interface ISettlementService
    {
        Task<PagedResult<SettlementDto>> GetPagedAsync(SettlementQuery query, CancellationToken ct = default);
        Task<SettlementDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<SettlementPreviewDto> CalculatePreviewAsync(CalculateSettlementDto dto, CancellationToken ct = default);
        Task<SettlementDto> CreateDraftAsync(CalculateSettlementDto dto, CancellationToken ct = default);
        Task<SettlementDto> FinalizeAsync(int id, CancellationToken ct = default);
        Task DeleteDraftAsync(int id, CancellationToken ct = default);
        Task<(byte[] Bytes, string FileName)> DownloadPdfAsync(int id, CancellationToken ct = default);
    }
}
