using Domain.Common;

namespace Domain.Entities
{
    public class EmployeeReference : AuditableEntity
    {
        public int EmployeeId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Relationship { get; set; } = string.Empty;
        public string? Organization { get; set; }
        public string? Designation { get; set; }
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? Notes { get; set; }
        public virtual Employee Employee { get; set; } = null!;
    }
}
