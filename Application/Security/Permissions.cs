namespace Application.Security
{
    public static class Permissions
    {
        public const string Wildcard = "*";

        public const string EmployeesView = "Employees.View";
        public const string EmployeesManage = "Employees.Manage";
        public const string EmployeesDelete = "Employees.Delete";
        public const string DocumentsManage = "Documents.Manage";
        public const string SalaryManage = "Salary.Manage";
        public const string HierarchyManage = "Hierarchy.Manage";

        public const string AttendanceView = "Attendance.View";
        public const string AttendanceManage = "Attendance.Manage";

        public const string LeaveView = "Leave.View";
        public const string LeaveApply = "Leave.Apply";
        public const string LeaveApprove = "Leave.Approve";
        public const string LeaveManage = "Leave.Manage";

        public const string LoansView = "Loans.View";
        public const string LoansManage = "Loans.Manage";
        public const string AdvancesRequest = "Advances.Request";
        public const string AdvancesApprove = "Advances.Approve";
        public const string AdvancesManage = "Advances.Manage";

        public const string PayrollSetupManage = "PayrollSetup.Manage";
        public const string PayrollView = "Payroll.View";
        public const string PayrollRun = "Payroll.Run";
        public const string PayrollFinalize = "Payroll.Finalize";
        public const string PayslipsView = "Payslips.View";
        public const string SettlementManage = "Settlement.Manage";

        public const string ReportsView = "Reports.View";
        public const string AuditView = "Audit.View";
        public const string UsersManage = "Users.Manage";
        public const string RolesManage = "Roles.Manage";
        public const string SettingsManage = "Settings.Manage";
        public const string MasterDataManage = "MasterData.Manage";

        public static readonly IReadOnlyList<string> All = new[]
        {
            EmployeesView, EmployeesManage, EmployeesDelete, DocumentsManage, SalaryManage, HierarchyManage,
            AttendanceView, AttendanceManage,
            LeaveView, LeaveApply, LeaveApprove, LeaveManage,
            LoansView, LoansManage, AdvancesRequest, AdvancesApprove, AdvancesManage,
            PayrollSetupManage, PayrollView, PayrollRun, PayrollFinalize, PayslipsView, SettlementManage,
            ReportsView, AuditView, UsersManage, RolesManage, SettingsManage, MasterDataManage
        };
    }
}
