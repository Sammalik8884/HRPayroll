using Domain.Common;

namespace Domain.Entities
{
    public class GradeAdvance : AuditableEntity
    {
        public int GradeId { get; set; }
        public decimal MaxAmount { get; set; }
        public decimal MaxPercentOfBasic { get; set; } = 50m;
        public virtual Grade Grade { get; set; } = null!;
    }
}
