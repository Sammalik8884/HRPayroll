using FluentValidation;
using Microsoft.AspNetCore.Mvc.Filters;

namespace HRPayroll.API.Filters
{
    public class ValidationFilter : IAsyncActionFilter
    {
        // Legacy master-data controllers have pre-existing validators whose strict rules (e.g. Company phone regex on empty strings)
        // would break already-working master-data screens if enforced globally here.
        private static readonly HashSet<string> _skippedControllers = new(StringComparer.Ordinal)
        {
            "CompanyController",
            "DepartmentController",
            "DesignationController",
            "GradeController",
            "SectionController",
            "ShiftController",
            "EmployeeStatusController"
        };

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var controllerName = context.Controller.GetType().Name;
            if (!_skippedControllers.Contains(controllerName))
            {
                foreach (var arg in context.ActionArguments.Values)
                {
                    if (arg == null) continue;
                    var argType = arg.GetType();
                    if (argType.IsPrimitive || argType == typeof(string) || argType == typeof(CancellationToken))
                        continue;

                    var validatorType = typeof(IValidator<>).MakeGenericType(argType);
                    if (context.HttpContext.RequestServices.GetService(validatorType) is IValidator validator)
                    {
                        var validationContext = new ValidationContext<object>(arg);
                        var result = await validator.ValidateAsync(validationContext, context.HttpContext.RequestAborted);
                        if (!result.IsValid)
                        {
                            var errors = result.Errors.Select(e => e.ErrorMessage).Distinct().ToList();
                            throw new Application.Exceptions.ValidationException("Validation failed", errors);
                        }
                    }
                }
            }

            await next();
        }
    }
}
