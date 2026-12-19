using Domain.Common;

namespace Domain.Entities
{
    /// <summary>Binds one HRM Company to exactly one tenant of an external suite product (mytecherp, fieldzenpro, ...).</summary>
    public class IntegrationConnection : AuditableEntity
    {
        public int CompanyId { get; set; }
        public virtual Company Company { get; set; } = null!;
        public string TargetProduct { get; set; } = string.Empty;
        public string ExternalTenantId { get; set; } = string.Empty;
        public string ExternalCompanyName { get; set; } = string.Empty;
        public string BaseApiUrl { get; set; } = string.Empty;
        public string WebhookEndpointPath { get; set; } = "/api/hrm-integration/inbound-webhook";
        public string ReturnPortalUrl { get; set; } = string.Empty;
        /// <summary>64 hex chars (256-bit) HMAC secret, unique per company.</summary>
        public string SharedSecret { get; set; } = string.Empty;
        public bool IsEnabled { get; set; } = true;
        public bool AutoPushFinances { get; set; } = true;
        public DateTime? LastConnectedAt { get; set; }
        public DateTime? LastSyncAt { get; set; }
        public string? LastSyncStatus { get; set; }
        public string? LastSyncError { get; set; }
    }
}