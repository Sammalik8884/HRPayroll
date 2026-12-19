

using Application.DTOs.Section;
using FluentValidation;

namespace Application.Validators
{
    public class CreateSectionValidator : AbstractValidator<CreateSectionDto>
    {
        public CreateSectionValidator() { 
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Name is required.")
            .MaximumLength(100).WithMessage("Name cannot exceed 100 characters.");
            


        }
    }
}
