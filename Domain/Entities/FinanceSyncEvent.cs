using Domain.Common;

namespace Domain.Entities
{
    /// <summary>Durable outbox row for every financial event HRM produces (works standalone and when an ERP is offline).</summary>
    public class FinanceSyncEvent : AuditableEntity
    {
        public int CompanyId { get; set; }
        public int? IntegrationConnectionId { get; set; }
        public string IdempotencyKey { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty;
        public string SourceEntityType { get; set; } = string.Empty;
        public int SourceEntityId { get; set; }
        public string ReferenceCode { get; set; } = string.Empty;
        public string Currency { get; set; } = "PKR";
        public decimal GrossAmount { get; set; }
        public decimal NetDisbursementAmount { get; set; }
        public decimal StatutoryLiabilitiesAmount { get; set; }
        public decimal RecoveriesAmount { get; set; }
        public string PayloadJson { get; set; } = "{}";
        /// <summary>StandaloneRecorded | Pending | Synced | DisbursedInErp | Failed</summary>
        public string SyncStatus { get; set; } = "StandaloneRecorded";
        public string? ExternalVoucherNumber { get; set; }
        public string? ExternalDisbursementRef { get; set; }
        public string? ExternalPaymentStatus { get; set; }
        public string? ExternalChequeOrBankRef { get; set; }
        public DateTime? SyncedAt { get; set; }
        public DateTime? DisbursedAt { get; set; }
        public int AttemptCount { get; set; }
        public string? LastError { get; set; }
    }
}