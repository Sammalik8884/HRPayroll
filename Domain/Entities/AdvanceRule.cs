using Domain.Common;

namespace Domain.Entities
{
    public class AdvanceRule : AuditableEntity
    {
        public int MinServiceMonths { get; set; }
        public int MaxAdvancesPerYear { get; set; } = 3;
        public bool IsActive { get; set; } = true;
    }
}
