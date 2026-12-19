using Application.Common;
using Domain.Enums;

namespace Application.DTOs.Employees
{
    public class EmployeeQuery : PagedQuery
    {
        public int? DepartmentId { get; set; }
        public int? DesignationId { get; set; }
        public int? GradeId { get; set; }
        public int? EmployeeStatusId { get; set; }
        public int? ShiftId { get; set; }
        public bool? IsActive { get; set; }
    }

    public class EmployeeListDto
    {
        public int Id { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string CNIC { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int DesignationId { get; set; }
        public string DesignationName { get; set; } = string.Empty;
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public int EmployeeStatusId { get; set; }
        public string EmployeeStatusName { get; set; } = string.Empty;
        public DateTime JoiningDate { get; set; }
        public decimal BasicSalary { get; set; }
        public bool IsActive { get; set; }
        public bool HasPhoto { get; set; }
        public int? ReportingManagerId { get; set; }
        public string? ReportingManagerName { get; set; }
    }

    public class EmployeeDetailsDto
    {
        public int Id { get; set; }
        // Personal
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string FatherName { get; set; } = string.Empty;
        public DateTime DateOfBirth { get; set; }
        public GenderEnum Gender { get; set; }
        public string CNIC { get; set; } = string.Empty;
        public DateTime? CNICExpiry { get; set; }
        public string? BloodGroup { get; set; }
        public string? MaritalStatus { get; set; }

        // Contact
        public string? PersonalEmail { get; set; }
        public string? PersonalPhone { get; set; }
        public string? PermanentAddress { get; set; }
        public string? CurrentAddress { get; set; }
        public string? EmergencyContactName { get; set; }
        public string? EmergencyContactPhone { get; set; }

        // Employment
        public string EmployeeCode { get; set; } = string.Empty;
        public DateTime JoiningDate { get; set; }
        public DateTime? ConfirmationDate { get; set; }
        public DateTime? ResignationDate { get; set; }
        public DateTime? TerminationDate { get; set; }
        public bool IsActive { get; set; }
        public decimal ServiceYears { get; set; }

        // Organization
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int DesignationId { get; set; }
        public string DesignationName { get; set; } = string.Empty;
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public int? ShiftId { get; set; }
        public string? ShiftName { get; set; }
        public int? SectionId { get; set; }
        public string? SectionName { get; set; }
        public int EmployeeStatusId { get; set; }
        public string EmployeeStatusName { get; set; } = string.Empty;
        public int? ReportingManagerId { get; set; }
        public string? ReportingManagerName { get; set; }

        // Salary
        public decimal BasicSalary { get; set; }

        // Bank & Tax
        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? IBAN { get; set; }
        public string? BankBranchCode { get; set; }
        public string? TaxNumber { get; set; }

        // System / Media
        public bool HasPhoto { get; set; }
        public int? UserId { get; set; }
    }

    public class EmployeeLookupDto
    {
        public int Id { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
    }

    public class CreateEmployeeDto
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FatherName { get; set; } = string.Empty;
        public DateTime DateOfBirth { get; set; }
        public GenderEnum Gender { get; set; }
        public string CNIC { get; set; } = string.Empty;
        public DateTime? CNICExpiry { get; set; }
        public string? BloodGroup { get; set; }
        public string? MaritalStatus { get; set; }

        public string? PersonalEmail { get; set; }
        public string? PersonalPhone { get; set; }
        public string? PermanentAddress { get; set; }
        public string? CurrentAddress { get; set; }
        public string? EmergencyContactName { get; set; }
        public string? EmergencyContactPhone { get; set; }

        public DateTime JoiningDate { get; set; }
        public DateTime? ConfirmationDate { get; set; }

        public int DepartmentId { get; set; }
        public int DesignationId { get; set; }
        public int GradeId { get; set; }
        public int? ShiftId { get; set; }
        public int? SectionId { get; set; }
        public int EmployeeStatusId { get; set; }
        public int? ReportingManagerId { get; set; }

        public decimal BasicSalary { get; set; }

        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? IBAN { get; set; }
        public string? BankBranchCode { get; set; }
        public string? TaxNumber { get; set; }
    }

    public class UpdateEmployeeDto
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FatherName { get; set; } = string.Empty;
        public DateTime DateOfBirth { get; set; }
        public GenderEnum Gender { get; set; }
        public string CNIC { get; set; } = string.Empty;
        public DateTime? CNICExpiry { get; set; }
        public string? BloodGroup { get; set; }
        public string? MaritalStatus { get; set; }

        public string? PersonalEmail { get; set; }
        public string? PersonalPhone { get; set; }
        public string? PermanentAddress { get; set; }
        public string? CurrentAddress { get; set; }
        public string? EmergencyContactName { get; set; }
        public string? EmergencyContactPhone { get; set; }

        public DateTime JoiningDate { get; set; }
        public DateTime? ConfirmationDate { get; set; }
        public DateTime? ResignationDate { get; set; }
        public DateTime? TerminationDate { get; set; }
        public bool IsActive { get; set; } = true;

        public int DepartmentId { get; set; }
        public int DesignationId { get; set; }
        public int GradeId { get; set; }
        public int? ShiftId { get; set; }
        public int? SectionId { get; set; }
        public int EmployeeStatusId { get; set; }
        public int? ReportingManagerId { get; set; }

        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? IBAN { get; set; }
        public string? BankBranchCode { get; set; }
        public string? TaxNumber { get; set; }
    }

    public class CreateEmployeeLoginDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}
