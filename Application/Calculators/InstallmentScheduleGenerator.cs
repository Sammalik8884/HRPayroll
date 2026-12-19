namespace Application.Calculators
{
    public sealed record ScheduledInstallment(int Number, DateTime DueDate, decimal Amount);

    /// <summary>
    /// Generates equal monthly loan installments, assigning any rounding remainder to the final installment.
    /// </summary>
    public static class InstallmentScheduleGenerator
    {
        public static IReadOnlyList<ScheduledInstallment> Generate(
            decimal totalAmount,
            int installmentCount,
            DateTime firstDueDate)
        {
            if (totalAmount <= 0)
                throw new ArgumentOutOfRangeException(nameof(totalAmount), "Loan amount must be positive.");
            if (installmentCount <= 0)
                throw new ArgumentOutOfRangeException(nameof(installmentCount), "Installment count must be positive.");

            var baseAmount = Math.Floor((totalAmount / installmentCount) * 100m) / 100m;
            var list = new List<ScheduledInstallment>(installmentCount);
            var startDate = firstDueDate.Date;

            decimal allocated = 0m;
            for (int i = 0; i < installmentCount; i++)
            {
                decimal amount = i == installmentCount - 1
                    ? totalAmount - allocated
                    : baseAmount;

                allocated += amount;
                list.Add(new ScheduledInstallment(i + 1, startDate.AddMonths(i), amount));
            }

            return list;
        }
    }
}
