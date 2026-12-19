using Application.DTOs.Employees;
using FluentValidation;

namespace Application.Validators.Employees
{
    public class CreateEmployeeValidator : AbstractValidator<CreateEmployeeDto>
    {
        public CreateEmployeeValidator()
        {
            RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.FatherName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.CNIC)
                .NotEmpty()
                .Matches(@"^\d{5}-?\d{7}-?\d$")
                .WithMessage("CNIC must be 13 digits (e.g. 35202-1234567-1 or 3520212345671).");
            RuleFor(x => x.DateOfBirth)
                .Must(dob =>
                {
                    var age = DateTime.Today.Year - dob.Year - (DateTime.Today < dob.Date.AddYears(DateTime.Today.Year - dob.Year) ? 1 : 0);
                    return age >= 16 && age <= 100;
                })
                .WithMessage("Employee age must be between 16 and 100 years.");
            RuleFor(x => x.BasicSalary).GreaterThan(0);
            RuleFor(x => x.DepartmentId).GreaterThan(0);
            RuleFor(x => x.DesignationId).GreaterThan(0);
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.EmployeeStatusId).GreaterThan(0);
            RuleFor(x => x.PersonalEmail)
                .EmailAddress()
                .When(x => !string.IsNullOrWhiteSpace(x.PersonalEmail));
            RuleFor(x => x.PersonalPhone)
                .MaximumLength(20)
                .When(x => !string.IsNullOrWhiteSpace(x.PersonalPhone));
            RuleFor(x => x.IBAN)
                .MaximumLength(34)
                .When(x => !string.IsNullOrWhiteSpace(x.IBAN));
        }
    }

    public class UpdateEmployeeValidator : AbstractValidator<UpdateEmployeeDto>
    {
        public UpdateEmployeeValidator()
        {
            RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.FatherName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.CNIC)
                .NotEmpty()
                .Matches(@"^\d{5}-?\d{7}-?\d$")
                .WithMessage("CNIC must be 13 digits (e.g. 35202-1234567-1 or 3520212345671).");
            RuleFor(x => x.DateOfBirth)
                .Must(dob =>
                {
                    var age = DateTime.Today.Year - dob.Year - (DateTime.Today < dob.Date.AddYears(DateTime.Today.Year - dob.Year) ? 1 : 0);
                    return age >= 16 && age <= 100;
                })
                .WithMessage("Employee age must be between 16 and 100 years.");
            RuleFor(x => x.DepartmentId).GreaterThan(0);
            RuleFor(x => x.DesignationId).GreaterThan(0);
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.EmployeeStatusId).GreaterThan(0);
            RuleFor(x => x.PersonalEmail)
                .EmailAddress()
                .When(x => !string.IsNullOrWhiteSpace(x.PersonalEmail));
            RuleFor(x => x.PersonalPhone)
                .MaximumLength(20)
                .When(x => !string.IsNullOrWhiteSpace(x.PersonalPhone));
            RuleFor(x => x.IBAN)
                .MaximumLength(34)
                .When(x => !string.IsNullOrWhiteSpace(x.IBAN));
        }
    }

    public class CreateEmployeeLoginValidator : AbstractValidator<CreateEmployeeLoginDto>
    {
        public CreateEmployeeLoginValidator()
        {
            RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(100);
            RuleFor(x => x.Password).NotEmpty().MinimumLength(8);
        }
    }

    public class CreateSalaryIncrementValidator : AbstractValidator<CreateSalaryIncrementDto>
    {
        public CreateSalaryIncrementValidator()
        {
            RuleFor(x => x.NewBasicSalary).GreaterThan(0);
            RuleFor(x => x.Reason).MaximumLength(300);
        }
    }

    public class SaveEmployeeReferenceValidator : AbstractValidator<SaveEmployeeReferenceDto>
    {
        public SaveEmployeeReferenceValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Relationship).NotEmpty().MaximumLength(50);
            RuleFor(x => x.Organization).MaximumLength(150);
            RuleFor(x => x.Designation).MaximumLength(100);
            RuleFor(x => x.Phone).MaximumLength(20);
            RuleFor(x => x.Email).EmailAddress().MaximumLength(100).When(x => !string.IsNullOrWhiteSpace(x.Email));
            RuleFor(x => x.Notes).MaximumLength(500);
        }
    }
}
