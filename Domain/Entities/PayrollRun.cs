using Domain.Common;
using Domain.Enums;

namespace Domain.Entities
{
    public class PayrollRun : AuditableEntity
    {
        public int Month { get; set; }
        public int Year { get; set; }
        public PayrollRunStatus Status { get; set; } = PayrollRunStatus.Provisional;
        public DateTime RunDate { get; set; }
        public string RunByUserId { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public int EmployeeCount { get; set; }
        public decimal TotalGross { get; set; }
        public decimal TotalNet { get; set; }
        public DateTime? FinalizedAt { get; set; }
        public string? FinalizedBy { get; set; }
        public int? CompanyId { get; set; }
        public virtual Company? Company { get; set; }
        public string? ErpSyncStatus { get; set; }
        public string? ErpVoucherNumber { get; set; }
        public string? ErpDisbursementRef { get; set; }
        public string? ErpPaymentReference { get; set; }
        public virtual ICollection<PayrollDetail> PayrollRunDetails { get; set; } = new List<PayrollDetail>();

    }
}
