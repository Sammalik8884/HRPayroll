using Application.Interfaces;
using Application.Payroll.Handlers;

namespace Application.Payroll
{
    public sealed class PayrollCalculator : IPayrollCalculationService
    {
        private static readonly IReadOnlyList<IPayrollHandler> DefaultHandlers = new IPayrollHandler[]
        {
            new AttendanceSummaryHandler(),
            new AbsentDeductionHandler(),
            new LateDeductionHandler(),
            new OvertimeHandler(),
            new AllowanceHandler(),
            new DeductionHandler(),
            new FundHandler(),
            new EobiHandler(),
            new SessiHandler(),
            new LoanDeductionHandler(),
            new AdvanceDeductionHandler(),
            new GrossSalaryHandler(),
            new NetSalaryHandler()
        };

        public IReadOnlyList<IPayrollHandler> Handlers => DefaultHandlers;

        public PayrollContext Calculate(PayrollContext ctx)
        {
            foreach (var handler in DefaultHandlers)
            {
                handler.Handle(ctx);
            }
            return ctx;
        }
    }
}
