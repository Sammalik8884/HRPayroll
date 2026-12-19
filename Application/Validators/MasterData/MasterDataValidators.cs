using Application.DTOs.MasterData;
using FluentValidation;

namespace Application.Validators.MasterData
{
    public class CreateGeoLocationValidator : AbstractValidator<CreateGeoLocationDto>
    {
        public CreateGeoLocationValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Type).NotEmpty().MaximumLength(50);
        }
    }

    public class UpdateGeoLocationValidator : AbstractValidator<UpdateGeoLocationDto>
    {
        public UpdateGeoLocationValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Type).NotEmpty().MaximumLength(50);
        }
    }

    public class CreateLocationValidator : AbstractValidator<CreateLocationDto>
    {
        public CreateLocationValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Address).NotEmpty().MaximumLength(300);
            RuleFor(x => x.GeoLocationId).GreaterThan(0);
        }
    }

    public class UpdateLocationValidator : AbstractValidator<UpdateLocationDto>
    {
        public UpdateLocationValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Address).NotEmpty().MaximumLength(300);
            RuleFor(x => x.GeoLocationId).GreaterThan(0);
        }
    }

    public class CreateLeaveTypeValidator : AbstractValidator<CreateLeaveTypeDto>
    {
        public CreateLeaveTypeValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(20);
            RuleFor(x => x.MaxCarryForwardDays).GreaterThanOrEqualTo(0);
        }
    }

    public class UpdateLeaveTypeValidator : AbstractValidator<UpdateLeaveTypeDto>
    {
        public UpdateLeaveTypeValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(20);
            RuleFor(x => x.MaxCarryForwardDays).GreaterThanOrEqualTo(0);
        }
    }

    public class CreatePublicHolidayValidator : AbstractValidator<CreatePublicHolidayDto>
    {
        public CreatePublicHolidayValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Date).NotEmpty();
        }
    }

    public class UpdatePublicHolidayValidator : AbstractValidator<UpdatePublicHolidayDto>
    {
        public UpdatePublicHolidayValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Date).NotEmpty();
        }
    }

    public class CreateFiscalCalendarValidator : AbstractValidator<CreateFiscalCalendarDto>
    {
        public CreateFiscalCalendarValidator()
        {
            RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
            RuleFor(x => x.EndDate).GreaterThan(x => x.StartDate)
                .WithMessage("EndDate must be after StartDate.");
        }
    }

    public class UpdateFiscalCalendarValidator : AbstractValidator<UpdateFiscalCalendarDto>
    {
        public UpdateFiscalCalendarValidator()
        {
            RuleFor(x => x.Year).InclusiveBetween(2000, 2100);
            RuleFor(x => x.EndDate).GreaterThan(x => x.StartDate)
                .WithMessage("EndDate must be after StartDate.");
        }
    }

    public class BulkUpdateSystemDefaultsValidator : AbstractValidator<BulkUpdateSystemDefaultsDto>
    {
        public BulkUpdateSystemDefaultsValidator()
        {
            RuleFor(x => x.Items).NotNull();
            RuleForEach(x => x.Items).ChildRules(item =>
            {
                item.RuleFor(i => i.Key).NotEmpty().MaximumLength(100);
                item.RuleFor(i => i.Value).NotNull();
            });
        }
    }
}
