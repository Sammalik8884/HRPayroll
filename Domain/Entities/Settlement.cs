using Domain.Common;


namespace Domain.Entities
{
    public class Settlement : AuditableEntity
    {
        public int EmployeeId { get; set; }
        public DateTime SettlementDate { get; set; }
        public DateTime LastWorkingDate { get; set; }
        public string SeparationType { get; set; } = "Resignation";
        public decimal GraduityAmount { get; set; }
        public decimal LeaveEncashmentAmount { get; set; }
        public decimal PendingSalary { get; set; }
        public decimal OutstandingLoan { get; set; }
        public decimal AdvanceRecovery { get; set; }
        public decimal OtherDeductions { get; set; }
        public decimal YearsOfService { get; set; }
        public decimal NetSettlement { get; set; }
        public string? Notes { get; set; }
        public bool IsFinal { get; set; } = false;
        public string? ErpSyncStatus { get; set; }
        public string? ErpVoucherNumber { get; set; }
        public string? ErpDisbursementRef { get; set; }
        public string? ErpPaymentReference { get; set; }
        public virtual Employee Employee { get; set; } = null!;

    }
}
