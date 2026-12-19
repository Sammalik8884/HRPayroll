
using Application.DTOs.Section;
using FluentValidation;

namespace Application.Validators
{
    public class UpdateSectionValidator : AbstractValidator<UpdateSectionDto>
    {
        public UpdateSectionValidator() {
            RuleFor(x => x.Name)
               .NotEmpty().WithMessage("Section name is required.")
               .MaximumLength(100).WithMessage("Section name must not exceed 100 characters.");
        }
    }
}
