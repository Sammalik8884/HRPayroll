using Application.DTOs.EmployeeStatus;
using FluentValidation;

namespace Application.Validators
{
    public class UpdateEmployeeStatusValidator : AbstractValidator<UpdateEmployeeStatusDto>
    {
        public UpdateEmployeeStatusValidator()
        {
          
            RuleFor(x => x.Name)
                .NotEmpty().WithMessage("Name is required.")
                .MaximumLength(100).WithMessage("Name cannot exceed 100 characters.");
        }
    }
}
