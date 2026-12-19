namespace Application.DTOs.Integration
{
    public class IntegrationConnectionDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string TargetProduct { get; set; } = string.Empty;
        public string ExternalTenantId { get; set; } = string.Empty;
        public string ExternalCompanyName { get; set; } = string.Empty;
        public string BaseApiUrl { get; set; } = string.Empty;
        public string ReturnPortalUrl { get; set; } = string.Empty;
        public bool IsEnabled { get; set; }
        public bool AutoPushFinances { get; set; }
        public DateTime? LastConnectedAt { get; set; }
        public DateTime? LastSyncAt { get; set; }
        public string? LastSyncStatus { get; set; }
        public string? LastSyncError { get; set; }
    }

    public class FinanceSyncEventDto
    {
        public int Id { get; set; }
        public string IdempotencyKey { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty;
        public string ReferenceCode { get; set; } = string.Empty;
        public string Currency { get; set; } = "PKR";
        public decimal GrossAmount { get; set; }
        public decimal NetDisbursementAmount { get; set; }
        public decimal StatutoryLiabilitiesAmount { get; set; }
        public decimal RecoveriesAmount { get; set; }
        public string SyncStatus { get; set; } = string.Empty;
        public string? ExternalVoucherNumber { get; set; }
        public string? ExternalDisbursementRef { get; set; }
        public string? ExternalPaymentStatus { get; set; }
        public string? ExternalChequeOrBankRef { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? SyncedAt { get; set; }
        public DateTime? DisbursedAt { get; set; }
        public int AttemptCount { get; set; }
        public string? LastError { get; set; }
    }

    public class IntegrationStatusDto
    {
        public bool IsConnected { get; set; }
        /// <summary>"Standalone" or "Connected"</summary>
        public string Mode { get; set; } = "Standalone";
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public IntegrationConnectionDto? Connection { get; set; }
        public int TotalEvents { get; set; }
        public int PendingEvents { get; set; }
        public int SyncedEvents { get; set; }
        public int DisbursedEvents { get; set; }
        public int FailedEvents { get; set; }
        public decimal TotalGross { get; set; }
        public decimal TotalNetDisbursement { get; set; }
        public List<FinanceSyncEventDto> RecentEvents { get; set; } = new();
    }

    public class UpdateConnectionDto
    {
        public bool? IsEnabled { get; set; }
        public bool? AutoPushFinances { get; set; }
    }

    public class PushPendingResultDto
    {
        public int Attempted { get; set; }
        public int Succeeded { get; set; }
        public int Failed { get; set; }
        public int BackfilledEvents { get; set; }
    }

    // ── Server-to-server contracts ──
    public class ProvisionRequestDto
    {
        public string TargetProduct { get; set; } = string.Empty;
        public string ExternalTenantId { get; set; } = string.Empty;
        public string CompanyName { get; set; } = string.Empty;
        public string? Address { get; set; }
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? Currency { get; set; }
        public string? ErpBaseApiUrl { get; set; }
        public string? ErpFrontendUrl { get; set; }
    }

    public class ProvisionResponseDto
    {
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string SharedSecret { get; set; } = string.Empty;
        public bool Created { get; set; }
    }

    public class WorkforceOfficeDto
    {
        public string ExternalKey { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
    }

    public class WorkforceEmployeeDto
    {
        public string ExternalKey { get; set; } = string.Empty;
        public string? EmployeeCode { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Cnic { get; set; }
        public string? Designation { get; set; }
        public string? Office { get; set; }
        public decimal BasicSalary { get; set; }
        public DateTime? JoiningDate { get; set; }
        public bool IsActive { get; set; } = true;
        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
    }

    public class WorkforceSyncRequestDto
    {
        public List<WorkforceOfficeDto> Offices { get; set; } = new();
        public List<WorkforceEmployeeDto> Employees { get; set; } = new();
    }

    public class WorkforceSyncEmployeeResultDto
    {
        public string? ExternalKey { get; set; }
        public int HrmEmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Department { get; set; }
        public string? Designation { get; set; }
        public decimal BasicSalary { get; set; }
        public bool IsActive { get; set; }
    }

    public class WorkforceSyncResultDto
    {
        public int DepartmentsCreated { get; set; }
        public int EmployeesCreated { get; set; }
        public int EmployeesUpdated { get; set; }
        public int TotalEmployees { get; set; }
        public List<WorkforceSyncEmployeeResultDto> Employees { get; set; } = new();
    }

    public class FieldInputItemDto
    {
        public string ExternalKey { get; set; } = string.Empty;
        public decimal OvertimeHours { get; set; }
        /// <summary>Pre-computed field overtime pay + performance bonus for the month (ERP owns the policy).</summary>
        public decimal FieldAllowanceAmount { get; set; }
    }

    public class FieldInputsRequestDto
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public List<FieldInputItemDto> Items { get; set; } = new();
    }

    public class DisbursementStatusDto
    {
        public string IdempotencyKey { get; set; } = string.Empty;
        public string? ExternalVoucherNumber { get; set; }
        public string? ExternalDisbursementRef { get; set; }
        public string PaymentStatus { get; set; } = "Disbursed";
        public string? ChequeOrBankRef { get; set; }
        public DateTime? DisbursedAt { get; set; }
    }

    public class SsoExchangeRequestDto
    {
        public string Email { get; set; } = string.Empty;
        public string? FullName { get; set; }
        public string? ErpRole { get; set; }
    }

    public class SsoTicketRedeemDto
    {
        public string Ticket { get; set; } = string.Empty;
    }

    public class ShowcaseRequestDto
    {
        public int? Year { get; set; }
        public int? Month { get; set; }
        public bool CreateSalaryAdvance { get; set; } = true;
    }

    public class ShowcaseResultDto
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public int EmployeeCount { get; set; }
        public int AttendanceRowsCreated { get; set; }
        public int? PayrollRunId { get; set; }
        public bool PayrollAlreadyFinalized { get; set; }
        public List<string> Steps { get; set; } = new();
        public List<FinanceSyncEventDto> Events { get; set; } = new();
    }
}