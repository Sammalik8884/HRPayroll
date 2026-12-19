namespace Application.Payroll
{
    public interface IPayrollHandler
    {
        int Step { get; }
        string Name { get; }
        void Handle(PayrollContext ctx);
    }
}
