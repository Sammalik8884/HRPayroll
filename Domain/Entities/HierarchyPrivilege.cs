using Domain.Common;

namespace Domain.Entities
{
    public class HierarchyPrivilege : BaseEntity
    {
        public int EmployeeId { get; set; }
        public bool CanApproveLeave { get; set; } = true;
        public bool CanApproveAdvance { get; set; } = false;
        public bool CanApproveLoan { get; set; } = false;
        public virtual Employee Employee { get; set; } = null!;
    }
}
