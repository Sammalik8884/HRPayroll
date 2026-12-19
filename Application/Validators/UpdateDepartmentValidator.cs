using Application.DTOs.Department;
using FluentValidation;

namespace Application.Validators
{
    public class UpdateDepartmentValidator : AbstractValidator<UpdateDepartmentDto>
    {
        public UpdateDepartmentValidator() {
            RuleFor(x => x.Name).NotEmpty().WithMessage("Department name is required.").MaximumLength(100).WithMessage("Department name must not exceed 100 characters.");
            RuleFor(x => x.CompanyId).GreaterThan(0).WithMessage("Company ID must be greater than 0.");
        }
    }
}
