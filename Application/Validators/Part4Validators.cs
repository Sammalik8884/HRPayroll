using Application.DTOs.Payroll;
using FluentValidation;

namespace Application.Validators
{
    public class SavePayrollComponentValidator : AbstractValidator<SavePayrollComponentDto>
    {
        public SavePayrollComponentValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Description).MaximumLength(100);
        }
    }

    public class SaveOvertimeRuleValidator : AbstractValidator<SaveOvertimeRuleDto>
    {
        public SaveOvertimeRuleValidator()
        {
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.Multiplier).GreaterThan(0).LessThanOrEqualTo(5);
            RuleFor(x => x.MinOTHours).GreaterThanOrEqualTo(0);
            RuleFor(x => x.MaxOTHours).GreaterThanOrEqualTo(0);
            When(x => x.MaxOTHours > 0, () =>
            {
                RuleFor(x => x.MaxOTHours)
                    .GreaterThanOrEqualTo(x => x.MinOTHours)
                    .WithMessage("MaxOTHours must be greater than or equal to MinOTHours.");
            });
        }
    }

    public class SaveGradeComponentValidator : AbstractValidator<SaveGradeComponentDto>
    {
        public SaveGradeComponentValidator()
        {
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.ComponentId).GreaterThan(0);
            RuleFor(x => x.Amount).GreaterThanOrEqualTo(0);
        }
    }

    public class SaveGradeFundValidator : AbstractValidator<SaveGradeFundDto>
    {
        public SaveGradeFundValidator()
        {
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.FundId).GreaterThan(0);
            RuleFor(x => x.EmployeeSharePercent).InclusiveBetween(0, 100);
            RuleFor(x => x.EmployerSharePercent).InclusiveBetween(0, 100);
        }
    }

    public class UpsertAllowanceOverrideValidator : AbstractValidator<UpsertEmployeeAllowanceOverrideDto>
    {
        public UpsertAllowanceOverrideValidator()
        {
            RuleFor(x => x.AllowanceId).GreaterThan(0);
            RuleFor(x => x.Amount).GreaterThanOrEqualTo(0);
        }
    }

    public class UpsertDeductionOverrideValidator : AbstractValidator<UpsertEmployeeDeductionOverrideDto>
    {
        public UpsertDeductionOverrideValidator()
        {
            RuleFor(x => x.DeductionId).GreaterThan(0);
            RuleFor(x => x.Amount).GreaterThanOrEqualTo(0);
        }
    }

    public class UpsertFundOverrideValidator : AbstractValidator<UpsertEmployeeFundOverrideDto>
    {
        public UpsertFundOverrideValidator()
        {
            RuleFor(x => x.FundId).GreaterThan(0);
            RuleFor(x => x.EmployeeSharePercent).InclusiveBetween(0, 100);
            RuleFor(x => x.EmployerSharePercent).InclusiveBetween(0, 100);
        }
    }

    public class CreateMonthAdditionValidator : AbstractValidator<CreateMonthAdditionDto>
    {
        public CreateMonthAdditionValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.ComponentId).GreaterThan(0);
            RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
            RuleFor(x => x.Month).InclusiveBetween(1, 12);
            RuleFor(x => x.Amount).GreaterThanOrEqualTo(0);
        }
    }

    public class CreatePayrollRunValidator : AbstractValidator<CreatePayrollRunDto>
    {
        public CreatePayrollRunValidator()
        {
            RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
            RuleFor(x => x.Month).InclusiveBetween(1, 12);
            RuleFor(x => x.Notes).MaximumLength(1000);
        }
    }

    public class SimulatePayrollValidator : AbstractValidator<SimulatePayrollDto>
    {
        public SimulatePayrollValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
            RuleFor(x => x.Month).InclusiveBetween(1, 12);
            When(x => x.BasicSalaryOverride.HasValue, () =>
            {
                RuleFor(x => x.BasicSalaryOverride!.Value).GreaterThan(0);
            });
        }
    }

    public class CalculateSettlementValidator : AbstractValidator<CalculateSettlementDto>
    {
        private static readonly string[] AllowedSeparations =
            { "Resignation", "Termination", "Retirement", "ContractEnd", "Death" };

        public CalculateSettlementValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.LastWorkingDate).NotEmpty();
            RuleFor(x => x.SeparationType)
                .NotEmpty()
                .MaximumLength(20)
                .Must(s => AllowedSeparations.Contains(s))
                .WithMessage($"SeparationType must be one of: {string.Join(", ", AllowedSeparations)}.");
            RuleFor(x => x.OtherDeductions).GreaterThanOrEqualTo(0);
            RuleFor(x => x.Notes).MaximumLength(1000);
        }
    }
}
