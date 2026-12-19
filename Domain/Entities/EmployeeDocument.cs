using Domain.Common;

namespace Domain.Entities
{
    public class EmployeeDocument : AuditableEntity
    {
        public int EmployeeId { get; set; }
        public string DocumentType { get; set; } = string.Empty;
        public string FileName { get; set; } = string.Empty;
        public string StoredPath { get; set; } = string.Empty;
        public string ContentType { get; set; } = string.Empty;
        public long SizeBytes { get; set; }
        public DateTime? ExpiryDate { get; set; }
        public string? Notes { get; set; }
        public virtual Employee Employee { get; set; } = null!;
    }
}
