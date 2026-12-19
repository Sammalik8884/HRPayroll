using Application.DTOs.Attendance;
using Application.DTOs.Leave;
using Application.DTOs.Loans;
using FluentValidation;

namespace Application.Validators
{
    public class MarkAttendanceValidator : AbstractValidator<MarkAttendanceDto>
    {
        public MarkAttendanceValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.AttendanceDate).NotEmpty();
            RuleFor(x => x.Remarks).MaximumLength(500);
        }
    }

    public class BulkAttendanceValidator : AbstractValidator<BulkAttendanceDto>
    {
        public BulkAttendanceValidator()
        {
            RuleFor(x => x.AttendanceDate).NotEmpty();
            RuleFor(x => x.Items).NotEmpty();
            RuleForEach(x => x.Items).ChildRules(i =>
            {
                i.RuleFor(x => x.EmployeeId).GreaterThan(0);
                i.RuleFor(x => x.Remarks).MaximumLength(500);
            });
        }
    }

    public class SaveRamzanSettingValidator : AbstractValidator<SaveRamzanSettingDto>
    {
        public SaveRamzanSettingValidator()
        {
            RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
            RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate);
        }
    }

    public class AssignRosterValidator : AbstractValidator<AssignRosterDto>
    {
        public AssignRosterValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.ShiftId).GreaterThan(0);
            RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate);
        }
    }

    public class GenerateRotationValidator : AbstractValidator<GenerateRotationDto>
    {
        public GenerateRotationValidator()
        {
            RuleFor(x => x.EmployeeIds).NotEmpty();
            RuleFor(x => x.ShiftIds).NotEmpty();
            RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate);
            RuleFor(x => x.RotationWeeks).InclusiveBetween(1, 52);
        }
    }

    public class SaveGradeLeaveValidator : AbstractValidator<SaveGradeLeaveDto>
    {
        public SaveGradeLeaveValidator()
        {
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.LeaveTypeId).GreaterThan(0);
            RuleFor(x => x.AnnualQuota).InclusiveBetween(0, 365);
        }
    }

    public class ApplyLeaveValidator : AbstractValidator<ApplyLeaveDto>
    {
        public ApplyLeaveValidator()
        {
            RuleFor(x => x.LeaveTypeId).GreaterThan(0);
            RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate);
            RuleFor(x => x.HalfDaySession).MaximumLength(30);
            RuleFor(x => x.Reason).MaximumLength(500);
            When(x => x.IsHalfDay, () =>
            {
                RuleFor(x => x.EndDate.Date).Equal(x => x.StartDate.Date)
                    .WithMessage("Half-day leave must start and end on the same date.");
            });
        }
    }

    public class CreateLeaveEncashValidator : AbstractValidator<CreateLeaveEncashDto>
    {
        public CreateLeaveEncashValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.LeaveTypeId).GreaterThan(0);
            RuleFor(x => x.Days).GreaterThan(0).LessThanOrEqualTo(365);
        }
    }

    public class CreateLoanValidator : AbstractValidator<CreateLoanDto>
    {
        public CreateLoanValidator()
        {
            RuleFor(x => x.EmployeeId).GreaterThan(0);
            RuleFor(x => x.LoanAmount).GreaterThan(0);
            RuleFor(x => x.TotalInstallments).InclusiveBetween(1, 120);
            RuleFor(x => x.Notes).MaximumLength(500);
        }
    }

    public class RequestAdvanceValidator : AbstractValidator<RequestAdvanceDto>
    {
        public RequestAdvanceValidator()
        {
            RuleFor(x => x.Amount).GreaterThan(0);
            RuleFor(x => x.Reason).MaximumLength(500);
        }
    }

    public class SaveAdvanceRuleValidator : AbstractValidator<SaveAdvanceRuleDto>
    {
        public SaveAdvanceRuleValidator()
        {
            RuleFor(x => x.MinServiceMonths).InclusiveBetween(0, 240);
            RuleFor(x => x.MaxAdvancesPerYear).InclusiveBetween(1, 50);
        }
    }

    public class SaveGradeAdvanceValidator : AbstractValidator<SaveGradeAdvanceDto>
    {
        public SaveGradeAdvanceValidator()
        {
            RuleFor(x => x.GradeId).GreaterThan(0);
            RuleFor(x => x.MaxAmount).GreaterThan(0);
            RuleFor(x => x.MaxPercentOfBasic).GreaterThan(0).LessThanOrEqualTo(500);
        }
    }
}
