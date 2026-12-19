namespace Domain.Entities
{
    /// <summary>
    /// Short-lived (60s), single-use SSO handoff ticket stored by SHA-256 hash so cross-server SSO works
    /// reliably across Azure App Service cold starts and multi-instance scale-out.
    /// </summary>
    public class IntegrationSsoTicket
    {
        public int Id { get; set; }
        public string TicketHash { get; set; } = string.Empty;
        public int UserId { get; set; }
        public int CompanyId { get; set; }
        public DateTime ExpiresAt { get; set; }
        public DateTime? ConsumedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
