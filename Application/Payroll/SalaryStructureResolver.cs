namespace Application.Payroll
{
    public static class SalaryStructureResolver
    {
        public static List<ResolvedComponent> ResolveComponents(
            IEnumerable<(int Id, decimal Amount)> grade,
            IEnumerable<(int Id, decimal Amount)> overrides,
            IEnumerable<(int Id, decimal Amount)> monthAdds,
            IReadOnlyDictionary<int, string> names)
        {
            var gradeMap = grade
                .GroupBy(x => x.Id)
                .ToDictionary(g => g.Key, g => g.Last().Amount);

            var overrideMap = overrides
                .GroupBy(x => x.Id)
                .ToDictionary(g => g.Key, g => g.Last().Amount);

            var monthMap = monthAdds
                .GroupBy(x => x.Id)
                .ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));

            var allIds = gradeMap.Keys
                .Union(overrideMap.Keys)
                .Union(monthMap.Keys)
                .Distinct();

            var result = new List<ResolvedComponent>();
            foreach (var id in allIds)
            {
                decimal? gradeAmt = gradeMap.TryGetValue(id, out var gVal) ? gVal : null;
                bool hasOverride = overrideMap.TryGetValue(id, out var oVal);
                decimal? overrideAmt = hasOverride ? oVal : null;
                decimal? monthAmt = monthMap.TryGetValue(id, out var mVal) ? mVal : null;

                decimal finalAmount = PayrollContext.RoundMoney((overrideAmt ?? gradeAmt ?? 0m) + (monthAmt ?? 0m));
                string name = names.TryGetValue(id, out var n) ? n : $"Component #{id}";

                result.Add(new ResolvedComponent(
                    id,
                    name,
                    gradeAmt,
                    overrideAmt,
                    monthAmt,
                    finalAmount,
                    hasOverride));
            }

            return result.OrderBy(r => r.Name, StringComparer.OrdinalIgnoreCase).ToList();
        }

        public static List<ResolvedFund> ResolveFunds(
            IEnumerable<(int Id, decimal EmpPct, decimal ErPct)> gradeFunds,
            IEnumerable<(int Id, decimal EmpPct, decimal ErPct)> employeeFunds,
            IEnumerable<(int Id, decimal Amount)> monthFunds,
            IReadOnlyDictionary<int, string> names)
        {
            var gradeMap = gradeFunds
                .GroupBy(x => x.Id)
                .ToDictionary(g => g.Key, g => g.Last());

            var empMap = employeeFunds
                .GroupBy(x => x.Id)
                .ToDictionary(g => g.Key, g => g.Last());

            var monthMap = monthFunds
                .GroupBy(x => x.Id)
                .ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));

            var allIds = gradeMap.Keys
                .Union(empMap.Keys)
                .Union(monthMap.Keys)
                .Distinct();

            var result = new List<ResolvedFund>();
            foreach (var id in allIds)
            {
                bool hasOverride = empMap.TryGetValue(id, out var eo);
                gradeMap.TryGetValue(id, out var gf);

                decimal empPct = hasOverride ? eo.EmpPct : (gradeMap.ContainsKey(id) ? gf.EmpPct : 0m);
                decimal erPct = hasOverride ? eo.ErPct : (gradeMap.ContainsKey(id) ? gf.ErPct : 0m);
                decimal monthAdd = monthMap.TryGetValue(id, out var mVal) ? mVal : 0m;
                string name = names.TryGetValue(id, out var n) ? n : $"Fund #{id}";

                result.Add(new ResolvedFund(
                    id,
                    name,
                    empPct,
                    erPct,
                    monthAdd,
                    hasOverride));
            }

            return result.OrderBy(r => r.Name, StringComparer.OrdinalIgnoreCase).ToList();
        }
    }
}
