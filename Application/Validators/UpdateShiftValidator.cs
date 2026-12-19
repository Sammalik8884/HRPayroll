using Application.DTOs.Shift;
using FluentValidation;

namespace Application.Validators
{
    public class UpdateShiftValidator : AbstractValidator<UpdateShiftDto>
    {
        public UpdateShiftValidator() {
            RuleFor(x => x.Name).NotEmpty().WithMessage("Name is required").MaximumLength(64);
            RuleFor(x => x.StandardHours).GreaterThan(0).WithMessage("Standard hours must be greater than 0");
            RuleFor(x => x.GraceMinutes).GreaterThanOrEqualTo(0).WithMessage("Grace minutes must be greater than or equal to 0");



        }
    }
}
