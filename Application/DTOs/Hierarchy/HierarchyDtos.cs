namespace Application.DTOs.Hierarchy
{
    public enum ApprovalType
    {
        Leave,
        Advance,
        Loan
    }

    public class AssignManagerDto
    {
        public int? ManagerId { get; set; }
    }

    public class BulkAssignManagerDto
    {
        public int? ManagerId { get; set; }
        public List<int> EmployeeIds { get; set; } = new();
    }

    public class OrgTreeNodeDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string EmployeeCode { get; set; } = string.Empty;
        public string Designation { get; set; } = string.Empty;
        public string Department { get; set; } = string.Empty;
        public int? ManagerId { get; set; }
        public int Level { get; set; }
        public int DirectReportCount { get; set; }
    }

    public class ManagerChainItemDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string EmployeeCode { get; set; } = string.Empty;
        public string Designation { get; set; } = string.Empty;
        public int Level { get; set; }
    }

    public class HierarchyReportItemDto
    {
        public int Id { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string DesignationName { get; set; } = string.Empty;
        public int? ReportingManagerId { get; set; }
        public bool IsActive { get; set; }
    }

    public class HierarchyPrivilegeDto
    {
        public int EmployeeId { get; set; }
        public string EmployeeName { get; set; } = string.Empty;
        public bool CanApproveLeave { get; set; }
        public bool CanApproveAdvance { get; set; }
        public bool CanApproveLoan { get; set; }
    }

    public class UpdateHierarchyPrivilegeDto
    {
        public bool CanApproveLeave { get; set; }
        public bool CanApproveAdvance { get; set; }
        public bool CanApproveLoan { get; set; }
    }
}
