using Application.Calculators;
using Application.DTOs.System;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Persistence.Seed
{
    public class SampleDataSeeder : ISampleDataSeeder
    {
        private readonly HRPayrollDbContext _db;

        public SampleDataSeeder(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<SampleSeedResultDto> SeedAsync(CancellationToken ct = default)
        {
            bool alreadySeeded = await _db.Employees.IgnoreQueryFilters()
                .AnyAsync(e => e.EmployeeCode.StartsWith("DEMO-"), ct)
                || await _db.SystemDefaults.AnyAsync(s => s.Key == "Demo.Seeded" && s.Value == "true", ct);

            if (alreadySeeded)
                throw new ConflictException("Demo sample data has already been seeded.");

            var rng = new Random(42);
            var res = new SampleSeedResultDto();

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                // 1. Company
                var company = await _db.Companies.OrderBy(c => c.Id).FirstOrDefaultAsync(ct);
                if (company is null)
                {
                    company = new Company
                    {
                        Name = "Apex Technologies (Pvt.) Ltd.",
                        Address = "Plot 14, Sector I-9/3, Islamabad",
                        Phone = "+92-51-5550100",
                        Email = "info@apextech.pk",
                        IsActive = true
                    };
                    await _db.Companies.AddAsync(company, ct);
                    await _db.SaveChangesAsync(ct);
                    res.CompaniesCreated++;
                }

                // 2. Departments (5)
                var deptNames = new[] { "Engineering", "Finance", "Human Resources", "Sales", "Operations" };
                var depts = await GetOrCreateNamedAsync(
                    deptNames,
                    _db.Departments,
                    d => d.Name,
                    name => new Department { Name = name, CompanyId = company.Id },
                    () => res.DepartmentsCreated++,
                    ct);

                // 3. Designations (10)
                var desigNames = new[]
                {
                    "Engineering Manager", "Senior Software Engineer", "Software Engineer",
                    "QA Analyst", "Finance Manager", "Accountant",
                    "HR Business Partner", "Talent Specialist", "Sales Executive", "Operations Lead"
                };
                var desigs = await GetOrCreateNamedAsync(
                    desigNames,
                    _db.Designations,
                    d => d.Name,
                    name => new Designation { Name = name, Description = name, IsActive = true },
                    () => res.DesignationsCreated++,
                    ct);

                // 4. Grades (G1, G2, G3)
                var gradeSpecs = new[]
                {
                    ("G1", "Entry / Associate"),
                    ("G2", "Mid / Senior Professional"),
                    ("G3", "Lead / Management")
                };
                var existingGrades = await _db.Grades.ToListAsync(ct);
                var gradeMap = existingGrades.ToDictionary(g => g.Name, StringComparer.OrdinalIgnoreCase);
                foreach (var (gName, desc) in gradeSpecs)
                {
                    if (!gradeMap.ContainsKey(gName))
                    {
                        var g = new Grade { Name = gName, Code = gName, Description = desc, IsActive = true };
                        await _db.Grades.AddAsync(g, ct);
                        gradeMap[gName] = g;
                        res.GradesCreated++;
                    }
                }
                await _db.SaveChangesAsync(ct);
                var grades = new[] { gradeMap["G1"], gradeMap["G2"], gradeMap["G3"] };

                // 5. Shifts (General, Evening)
                var existingShifts = await _db.Shifts.ToListAsync(ct);
                var generalShift = existingShifts.FirstOrDefault(s => s.Name.Equals("General", StringComparison.OrdinalIgnoreCase));
                if (generalShift is null)
                {
                    generalShift = new Shift
                    {
                        Name = "General",
                        StartTime = new TimeOnly(9, 0),
                        EndTime = new TimeOnly(17, 0),
                        GraceMinutes = 15,
                        LateAfterMinutes = 15,
                        HalfDayMinutes = 120,
                        StandardHours = 8m,
                        IsActive = true
                    };
                    await _db.Shifts.AddAsync(generalShift, ct);
                }
                if (!existingShifts.Any(s => s.Name.Equals("Evening", StringComparison.OrdinalIgnoreCase)))
                {
                    await _db.Shifts.AddAsync(new Shift
                    {
                        Name = "Evening",
                        StartTime = new TimeOnly(14, 0),
                        EndTime = new TimeOnly(22, 0),
                        GraceMinutes = 15,
                        LateAfterMinutes = 15,
                        HalfDayMinutes = 120,
                        StandardHours = 8m,
                        IsActive = true
                    }, ct);
                }

                // 6. EmployeeStatuses
                var statuses = await GetOrCreateNamedAsync(
                    new[] { "Permanent", "Probation" },
                    _db.EmployeeStatuses,
                    s => s.Name,
                    name => new EmployeeStatus { Name = name, IsActive = true },
                    null,
                    ct);
                await _db.SaveChangesAsync(ct);

                // Ensure Attendance.DefaultShiftId is set if blank
                var defShiftSetting = await _db.SystemDefaults.FirstOrDefaultAsync(s => s.Key == "Attendance.DefaultShiftId", ct);
                if (defShiftSetting is not null && string.IsNullOrWhiteSpace(defShiftSetting.Value))
                    defShiftSetting.Value = generalShift.Id.ToString();

                // 7. LeaveTypes + GradeLeaves
                var leaveSpecs = new[]
                {
                    ("Annual Leave", true, true, 10, 14m),
                    ("Sick Leave", true, false, 0, 8m),
                    ("Casual Leave", true, false, 0, 10m),
                    ("Unpaid Leave", false, false, 0, 30m)
                };
                var existingLt = await _db.LeaveTypes.ToDictionaryAsync(l => l.Name, StringComparer.OrdinalIgnoreCase, ct);
                var leaveTypes = new List<LeaveType>();
                foreach (var (name, isPaid, cf, maxCf, _) in leaveSpecs)
                {
                    if (!existingLt.TryGetValue(name, out var lt))
                    {
                        lt = new LeaveType
                        {
                            Name = name,
                            IsPaid = isPaid,
                            IsCarryForwardable = cf,
                            MaxCarryForwardDays = maxCf
                        };
                        await _db.LeaveTypes.AddAsync(lt, ct);
                        existingLt[name] = lt;
                    }
                    leaveTypes.Add(lt);
                }
                await _db.SaveChangesAsync(ct);

                var existingGl = (await _db.GradeLeaves.AsNoTracking().ToListAsync(ct))
                    .Select(x => (x.GradeId, x.LeaveTypeId)).ToHashSet();
                foreach (var g in grades)
                {
                    foreach (var (name, _, _, _, quota) in leaveSpecs)
                    {
                        var lt = existingLt[name];
                        if (!existingGl.Contains((g.Id, lt.Id)))
                        {
                            await _db.GradeLeaves.AddAsync(new GradeLeave { GradeId = g.Id, LeaveTypeId = lt.Id, AnnualQuota = quota }, ct);
                        }
                    }
                }

                // 8. Allowances, Deduction, Fund, OvertimeRule + Grade assignments
                var allowNames = new[] { "House Rent", "Medical", "Conveyance" };
                var allowances = await GetOrCreateNamedAsync(
                    allowNames,
                    _db.Allowances,
                    a => a.Name,
                    name => new Allowance { Name = name, Description = $"{name} Allowance", IsActive = true },
                    null,
                    ct);
                var ded = await _db.Deductions.FirstOrDefaultAsync(d => d.Name == "Canteen", ct);
                if (ded is null)
                {
                    ded = new Deduction { Name = "Canteen", Description = "Subsidized Canteen Meal", IsActive = true };
                    await _db.Deductions.AddAsync(ded, ct);
                }
                var pf = await _db.Funds.FirstOrDefaultAsync(f => f.Name == "Provident Fund", ct);
                if (pf is null)
                {
                    pf = new Fund { Name = "Provident Fund", Description = "Employee & Employer PF", IsActive = true };
                    await _db.Funds.AddAsync(pf, ct);
                }
                await _db.SaveChangesAsync(ct);

                var gaSet = (await _db.GradeAllowances.AsNoTracking().ToListAsync(ct)).Select(x => (x.GradeId, x.AllowanceId)).ToHashSet();
                var gdSet = (await _db.GradeDeductions.AsNoTracking().ToListAsync(ct)).Select(x => (x.GradeId, x.DeductionId)).ToHashSet();
                var gfSet = (await _db.GradeFunds.AsNoTracking().ToListAsync(ct)).Select(x => (x.GradeId, x.FundId)).ToHashSet();
                var otSet = (await _db.OvertimeRules.AsNoTracking().Select(x => x.GradeId).ToListAsync(ct)).ToHashSet();

                for (int gi = 0; gi < grades.Length; gi++)
                {
                    var g = grades[gi];
                    decimal scale = gi == 0 ? 1m : gi == 1 ? 1.5m : 2.2m;
                    decimal[] baseAmts = { 12000m, 5000m, 4000m };

                    for (int ai = 0; ai < allowances.Count; ai++)
                    {
                        if (!gaSet.Contains((g.Id, allowances[ai].Id)))
                        {
                            await _db.GradeAllowances.AddAsync(new GradeAllowance
                            {
                                GradeId = g.Id,
                                AllowanceId = allowances[ai].Id,
                                Amount = Math.Round(baseAmts[ai] * scale, 0)
                            }, ct);
                        }
                    }

                    if (!gdSet.Contains((g.Id, ded.Id)))
                        await _db.GradeDeductions.AddAsync(new GradeDeduction { GradeId = g.Id, DeductionId = ded.Id, Amount = 1500m }, ct);

                    if (!gfSet.Contains((g.Id, pf.Id)))
                        await _db.GradeFunds.AddAsync(new GradeFund { GradeId = g.Id, FundId = pf.Id, EmployeeSharePercent = 8.33m, EmployerSharePercent = 8.33m }, ct);

                    if (!otSet.Contains(g.Id))
                        await _db.OvertimeRules.AddAsync(new OvertimeRule { GradeId = g.Id, Multiplier = 1.5m, MinOTHours = 0, MaxOTHours = 40 }, ct);
                }

                // 9. Recurring Public Holidays
                var holidaysSpec = new[]
                {
                    ("Kashmir Day", new DateTime(2026, 2, 5)),
                    ("Pakistan Day", new DateTime(2026, 3, 23)),
                    ("Labour Day", new DateTime(2026, 5, 1)),
                    ("Independence Day", new DateTime(2026, 8, 14)),
                    ("Quaid Day / Christmas", new DateTime(2026, 12, 25))
                };
                var existingHols = await _db.PublicHolidays.Select(h => h.Name).ToListAsync(ct);
                var holSet = existingHols.ToHashSet(StringComparer.OrdinalIgnoreCase);
                foreach (var (hName, hDate) in holidaysSpec)
                {
                    if (!holSet.Contains(hName))
                        await _db.PublicHolidays.AddAsync(new PublicHoliday { Name = hName, Date = hDate, IsRecurringYearly = true }, ct);
                }

                await _db.SaveChangesAsync(ct);

                // 10. 20 realistic Pakistani employees
                var people = new (string First, string Last, string Father, GenderEnum Gender)[]
                {
                    ("Hamza", "Raza", "Raza Hussain", GenderEnum.Male),
                    ("Zainab", "Malik", "Tariq Malik", GenderEnum.Female),
                    ("Bilal", "Ahmed", "Shafiq Ahmed", GenderEnum.Male),
                    ("Ayesha", "Siddiqa", "Khalid Siddiqui", GenderEnum.Female),
                    ("Usman", "Farooq", "Farooq Azam", GenderEnum.Male),
                    ("Fatima", "Noor", "Noor Muhammad", GenderEnum.Female),
                    ("Saad", "Qureshi", "Javed Qureshi", GenderEnum.Male),
                    ("Hira", "Khan", "Imran Khan", GenderEnum.Female),
                    ("Danish", "Ali", "Akbar Ali", GenderEnum.Male),
                    ("Sana", "Waheed", "Abdul Waheed", GenderEnum.Female),
                    ("Hassan", "Sheikh", "Nadeem Sheikh", GenderEnum.Male),
                    ("Mariam", "Bhatti", "Sajid Bhatti", GenderEnum.Female),
                    ("Umar", "Jutt", "Aslam Jutt", GenderEnum.Male),
                    ("Nadia", "Zafar", "Zafar Iqbal", GenderEnum.Female),
                    ("Taimoor", "Chaudhry", "Arshad Chaudhry", GenderEnum.Male),
                    ("Anum", "Butt", "Rashid Butt", GenderEnum.Female),
                    ("Fawad", "Mirza", "Zahid Mirza", GenderEnum.Male),
                    ("Maham", "Ashraf", "M. Ashraf", GenderEnum.Female),
                    ("Kamran", "Abbasi", "Riaz Abbasi", GenderEnum.Male),
                    ("Iqra", "Rehman", "Habib ur Rehman", GenderEnum.Female)
                };

                var banks = new[] { "HBL", "Meezan Bank", "UBL", "MCB", "Bank Alfalah" };
                var createdEmps = new List<Employee>(20);
                var permStatus = statuses[0];
                var probStatus = statuses.Count > 1 ? statuses[1] : statuses[0];

                for (int i = 0; i < 20; i++)
                {
                    var p = people[i];
                    var dept = depts[i / 4]; // 4 per dept; index 0,4,8,12,16 are dept leads
                    bool isLead = (i % 4) == 0;
                    int gradeIdx = isLead ? 2 : (i % 3 == 0 ? 1 : 0);
                    var grade = grades[gradeIdx];

                    decimal basic = gradeIdx switch
                    {
                        0 => rng.Next(45, 81) * 1000m,
                        1 => rng.Next(90, 151) * 1000m,
                        _ => rng.Next(160, 251) * 1000m
                    };

                    int joinYear = rng.Next(2019, 2026);
                    int joinMonth = rng.Next(1, 12);
                    var joinDate = new DateTime(joinYear, joinMonth, rng.Next(1, 25));
                    var dob = new DateTime(rng.Next(1985, 2001), rng.Next(1, 13), rng.Next(1, 28));
                    var cnic = $"352021000{(i + 1):000}{(i % 9) + 1}";
                    var code = $"DEMO-{(i + 1):000}";

                    var emp = new Employee
                    {
                        FirstName = p.First,
                        LastName = p.Last,
                        FatherName = p.Father,
                        DateOfBirth = dob,
                        Gender = p.Gender,
                        CNIC = cnic,
                        PersonalEmail = $"{p.First.ToLowerInvariant()}.{p.Last.ToLowerInvariant()}@demo.local",
                        PersonalPhone = $"0300{rng.Next(1000000, 9999999)}",
                        EmployeeCode = code,
                        JoiningDate = joinDate,
                        ConfirmationDate = joinYear < 2025 ? joinDate.AddMonths(3) : null,
                        DepartmentId = dept.Id,
                        DesignationId = desigs[i % desigs.Count].Id,
                        GradeId = grade.Id,
                        ShiftId = generalShift.Id,
                        EmployeeStatusId = isLead || joinYear < 2025 ? permStatus.Id : probStatus.Id,
                        BasicSalary = basic,
                        BankName = banks[i % banks.Length],
                        BankAccountNumber = $"00{(100000000 + i * 137):000000000}",
                        BankBranchCode = $"0{(101 + (i % 5)):000}",
                        IBAN = $"PK36HABB0000000000{(1000 + i):0000}",
                        IsActive = true
                    };
                    createdEmps.Add(emp);
                }

                await _db.Employees.AddRangeAsync(createdEmps, ct);
                await _db.SaveChangesAsync(ct);
                res.EmployeesCreated = createdEmps.Count;

                // Assign reporting managers (first employee of each dept leads the other 3)
                for (int dIdx = 0; dIdx < depts.Count; dIdx++)
                {
                    var lead = createdEmps[dIdx * 4];
                    for (int m = 1; m < 4; m++)
                    {
                        createdEmps[dIdx * 4 + m].ReportingManagerId = lead.Id;
                    }
                }

                // Initial SalaryIncrement records
                var increments = createdEmps.Select(e => new SalaryIncrement
                {
                    EmployeeId = e.Id,
                    OldBasicSalary = 0m,
                    NewBasicSalary = e.BasicSalary,
                    EffectiveDate = e.JoiningDate,
                    Reason = "Demo seed initial basic salary"
                }).ToList();
                await _db.SalaryIncrements.AddRangeAsync(increments, ct);

                // 11. Attendance for previous month + current month up to yesterday
                var today = DateTime.UtcNow.Date;
                var prevMonthStart = new DateTime(today.Year, today.Month, 1).AddMonths(-1);
                var attEnd = today.AddDays(-1);
                var shiftRule = new ShiftRule(
                    generalShift.StartTime,
                    generalShift.EndTime,
                    generalShift.GraceMinutes,
                    generalShift.LateAfterMinutes,
                    generalShift.HalfDayMinutes,
                    generalShift.StandardHours);

                var attBatch = new List<Domain.Entities.Attendance>();
                if (attEnd >= prevMonthStart)
                {
                    foreach (var emp in createdEmps)
                    {
                        for (var d = prevMonthStart; d <= attEnd; d = d.AddDays(1))
                        {
                            if (d.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
                                continue;

                            int roll = rng.Next(100);
                            TimeOnly? tIn;
                            TimeOnly? tOut;

                            if (roll < 85)
                            {
                                tIn = new TimeOnly(9, rng.Next(0, 12));
                                tOut = new TimeOnly(17, rng.Next(0, 45));
                            }
                            else if (roll < 93)
                            {
                                tIn = new TimeOnly(9, rng.Next(20, 55));
                                tOut = new TimeOnly(17, rng.Next(10, 45));
                            }
                            else if (roll < 97)
                            {
                                tIn = null;
                                tOut = null;
                            }
                            else
                            {
                                tIn = new TimeOnly(11, rng.Next(15, 45));
                                tOut = new TimeOnly(16, 0);
                            }

                            var calc = AttendanceCalculator.Calculate(tIn, tOut, shiftRule, false, false);
                            attBatch.Add(new Domain.Entities.Attendance
                            {
                                EmployeeId = emp.Id,
                                AttendanceDate = d,
                                TimeIn = tIn,
                                TimeOut = tOut,
                                Status = calc.Status,
                                WorkHours = calc.WorkHours,
                                OTHours = calc.OverTimeHours,
                                LateMinutes = calc.LateMinutes,
                                ShiftId = generalShift.Id,
                                IsManualEntry = false,
                                Remarks = "Demo biometric seed"
                            });
                        }
                    }

                    await _db.Attendances.AddRangeAsync(attBatch, ct);
                    res.AttendanceRecordsCreated = attBatch.Count;
                }

                // 12. 1 Active Loan (60,000 / 12)
                var loanFirstDue = new DateTime(today.Year, today.Month, 1).AddMonths(1);
                var schedule = InstallmentScheduleGenerator.Generate(60000m, 12, loanFirstDue);
                var loan = new Loan
                {
                    EmployeeId = createdEmps[1].Id,
                    LoanAmount = 60000m,
                    RemainingBalance = 60000m,
                    TotalInstallments = 12,
                    RemainingInstallments = 12,
                    InstallmentAmount = schedule[0].Amount,
                    IssueDate = today,
                    EndDate = schedule[^1].DueDate,
                    Status = LoanStatus.Active,
                    Notes = "Demo staff loan"
                };
                foreach (var s in schedule)
                {
                    loan.Installments.Add(new LoanInstallment
                    {
                        InstallmentNumber = s.Number,
                        DueDate = s.DueDate,
                        Amount = s.Amount
                    });
                }
                await _db.Loans.AddAsync(loan, ct);
                res.LoansCreated = 1;

                // 13. 1 Approved Advance (recovery next month)
                await _db.Advances.AddAsync(new Advance
                {
                    EmployeeId = createdEmps[2].Id,
                    Amount = 15000m,
                    RequestDate = today,
                    Status = AdvanceStatus.Approved,
                    RecoveryMonth = new DateTime(today.Year, today.Month, 1).AddMonths(1),
                    ApprovedById = createdEmps[0].Id,
                    IsRecovered = false,
                    Reason = "Demo medical emergency advance"
                }, ct);
                res.AdvancesCreated = 1;

                // 14. 3 Leave requests (1 Pending, 2 Approved)
                var annualLeave = leaveTypes[0];
                var leave1Date = today.AddDays(7);
                var leave2Date = today.AddDays(-5);
                var leave3Date = today.AddDays(-2);
                await _db.EmployeeLeaves.AddRangeAsync(new[]
                {
                    new EmployeeLeave
                    {
                        EmployeeId = createdEmps[3].Id,
                        LeaveTypeId = annualLeave.Id,
                        StartDate = leave1Date,
                        EndDate = leave1Date.AddDays(1),
                        TotalDays = 2m,
                        Status = LeaveStatus.Pending,
                        Reason = "Demo family trip"
                    },
                    new EmployeeLeave
                    {
                        EmployeeId = createdEmps[5].Id,
                        LeaveTypeId = leaveTypes[1].Id,
                        StartDate = leave2Date,
                        EndDate = leave2Date,
                        TotalDays = 1m,
                        Status = LeaveStatus.Approved,
                        ApprovedById = createdEmps[4].Id,
                        ActionedAt = today,
                        Reason = "Demo sick leave"
                    },
                    new EmployeeLeave
                    {
                        EmployeeId = createdEmps[6].Id,
                        LeaveTypeId = leaveTypes[2].Id,
                        StartDate = leave3Date,
                        EndDate = leave3Date,
                        TotalDays = 1m,
                        Status = LeaveStatus.Approved,
                        ApprovedById = createdEmps[4].Id,
                        ActionedAt = today,
                        Reason = "Demo casual leave"
                    }
                }, ct);
                res.LeavesCreated = 3;

                var marker = await _db.SystemDefaults.FirstOrDefaultAsync(s => s.Key == "Demo.Seeded", ct);
                if (marker is null)
                    await _db.SystemDefaults.AddAsync(new SystemDefault { Key = "Demo.Seeded", Value = "true" }, ct);
                else
                    marker.Value = "true";

                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);

                return res;
            }
            catch
            {
                await tx.RollbackAsync(ct);
                throw;
            }
        }

        private async Task<List<TEntity>> GetOrCreateNamedAsync<TEntity>(
            IEnumerable<string> names,
            DbSet<TEntity> set,
            Func<TEntity, string> nameSelector,
            Func<string, TEntity> createFunc,
            Action? onCreated,
            CancellationToken ct) where TEntity : class
        {
            var existing = await set.ToListAsync(ct);
            var map = existing.ToDictionary(nameSelector, StringComparer.OrdinalIgnoreCase);
            var list = new List<TEntity>();
            foreach (var name in names)
            {
                if (!map.TryGetValue(name, out var item))
                {
                    item = createFunc(name);
                    await set.AddAsync(item, ct);
                    map[name] = item;
                    onCreated?.Invoke();
                }
                list.Add(item);
            }
            await _db.SaveChangesAsync(ct);
            return list;
        }
    }
}
