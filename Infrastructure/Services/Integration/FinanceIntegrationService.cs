using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Application.DTOs.Integration;
using Application.Exceptions;
using Application.Interfaces;
using Application.Payroll;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Infrastructure.Services.Integration
{
    public class FinanceIntegrationService : IFinanceIntegrationService
    {
        public const string PayrollEvent = "PAYROLL_RUN_FINALIZED";
        public const string AdvanceEvent = "ADVANCE_APPROVED";
        public const string LoanEvent = "LOAN_ISSUED";
        public const string SettlementEvent = "SETTLEMENT_FINALIZED";

        private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
        // Server-to-server calls to the connected ERP; short timeout so HRM never hangs on an offline ERP.
        private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(20) };

        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;
        private readonly ILogger<FinanceIntegrationService> _logger;

        public FinanceIntegrationService(
            HRPayrollDbContext db,
            ICurrentUserService currentUser,
            ILogger<FinanceIntegrationService> logger)
        {
            _db = db;
            _currentUser = currentUser;
            _logger = logger;
        }

        // ───────────────────────── Publish hooks (never throw) ─────────────────────────
        public async Task PublishPayrollRunFinalizedAsync(int payrollRunId, CancellationToken ct = default)
        {
            try
            {
                var run = await _db.PayrollRuns.IgnoreQueryFilters().FirstOrDefaultAsync(r => r.Id == payrollRunId, ct);
                if (run is null) return;
                var companyId = await ResolveCompanyIdAsync(run.CompanyId, ct);
                var key = $"{companyId}:{PayrollEvent}:{run.Id}:1";
                if (await _db.FinanceSyncEvents.IgnoreQueryFilters().AnyAsync(e => e.IdempotencyKey == key, ct)) return;

                var company = await _db.Companies.IgnoreQueryFilters().AsNoTracking().FirstAsync(c => c.Id == companyId, ct);
                var details = await _db.PayrollDetails.AsNoTracking()
                    .Include(d => d.Employee).ThenInclude(e => e.Department)
                    .Include(d => d.Employee).ThenInclude(e => e.Designation)
                    .Where(d => d.PayrollRunId == run.Id).ToListAsync(ct);

                decimal basic = 0, allow = 0, ot = 0, gross = 0, net = 0, eobiEmp = 0, eobiEr = 0, sessi = 0, fundEmp = 0, fundEr = 0, loan = 0, adv = 0;
                var employees = new List<object>();
                foreach (var d in details)
                {
                    decimal er = 0;
                    if (!string.IsNullOrWhiteSpace(d.BreakdownJson))
                    {
                        try { er = JsonSerializer.Deserialize<PayrollBreakdown>(d.BreakdownJson, Json)?.EobiEmployer ?? 0m; } catch { /* legacy breakdown */ }
                    }
                    basic += d.BasicSalary; allow += d.TotalAllowances; ot += d.OvertimeAmount; gross += d.GrossSalary; net += d.NetSalary;
                    eobiEmp += d.EOBI; eobiEr += er; sessi += d.SESSI; fundEmp += d.TotalFundsEmployee; fundEr += d.TotalFundsEmployer;
                    loan += d.LoanDeduction; adv += d.AdvanceDeduction;
                    employees.Add(new
                    {
                        employeeCode = d.Employee.EmployeeCode,
                        name = $"{d.Employee.FirstName} {d.Employee.LastName}".Trim(),
                        email = d.Employee.PersonalEmail,
                        externalKey = d.Employee.ExternalEmployeeKey,
                        department = d.Employee.Department?.Name ?? "General",
                        designation = d.Employee.Designation?.Name,
                        basic = d.BasicSalary, allowances = d.TotalAllowances, overtime = d.OvertimeAmount,
                        penalties = d.AbsentDeduction + d.LateDeduction,
                        gross = d.GrossSalary, net = d.NetSalary
                    });
                }

                var otherDeductions = Round(gross - net - eobiEmp - sessi - fundEmp - loan - adv);
                if (otherDeductions < 0) otherDeductions = 0; // never post a negative liability line
                var statutory = Round(eobiEmp + eobiEr + sessi);
                var funds = Round(fundEmp + fundEr);
                var recoveries = Round(loan + adv);

                var departments = details.GroupBy(d => d.Employee.Department?.Name ?? "General")
                    .Select(g => new { name = g.Key, employeeCount = g.Count(), gross = Round(g.Sum(x => x.GrossSalary)), net = Round(g.Sum(x => x.NetSalary)) })
                    .OrderBy(x => x.name).ToList();

                var reference = $"PR-{run.Year}-{run.Month:00}";
                var payload = new
                {
                    idempotencyKey = key, eventType = PayrollEvent, hrmCompanyId = companyId, hrmSourceEntityId = run.Id,
                    referenceCode = reference, periodYear = run.Year, periodMonth = run.Month, currency = company.Currency,
                    summary = $"Payroll {run.Year}-{run.Month:00} finalized for {details.Count} employees",
                    employeeCount = details.Count,
                    grossAmount = Round(gross), netPayableAmount = Round(net),
                    statutoryLiabilitiesAmount = statutory, recoveriesAmount = recoveries,
                    totals = new
                    {
                        basic = Round(basic), allowances = Round(allow), overtime = Round(ot), gross = Round(gross), net = Round(net),
                        eobiEmployee = Round(eobiEmp), eobiEmployer = Round(eobiEr), sessi = Round(sessi),
                        fundsEmployee = Round(fundEmp), fundsEmployer = Round(fundEr),
                        loanDeduction = Round(loan), advanceDeduction = Round(adv), otherDeductions
                    },
                    departments, employees
                };

                await EnqueueAsync(companyId, key, PayrollEvent, "PayrollRun", run.Id, reference, company.Currency,
                    Round(gross), Round(net), statutory + funds, recoveries, payload, ct);
            }
            catch (Exception ex) { _logger.LogError(ex, "Finance publish failed for payroll run {RunId}; HRM operation unaffected.", payrollRunId); }
        }

        public async Task PublishAdvanceApprovedAsync(int advanceId, CancellationToken ct = default)
        {
            try
            {
                var adv = await _db.Advances.IgnoreQueryFilters().Include(a => a.Employee).ThenInclude(e => e.Department)
                    .FirstOrDefaultAsync(a => a.Id == advanceId, ct);
                if (adv is null) return;
                var companyId = await ResolveCompanyIdAsync(adv.Employee.CompanyId, ct);
                var key = $"{companyId}:{AdvanceEvent}:{adv.Id}:1";
                if (await _db.FinanceSyncEvents.IgnoreQueryFilters().AnyAsync(e => e.IdempotencyKey == key, ct)) return;
                var company = await _db.Companies.IgnoreQueryFilters().AsNoTracking().FirstAsync(c => c.Id == companyId, ct);
                var reference = $"ADV-{adv.Id:D5}";
                var payload = new
                {
                    idempotencyKey = key, eventType = AdvanceEvent, hrmCompanyId = companyId, hrmSourceEntityId = adv.Id,
                    referenceCode = reference, currency = company.Currency,
                    summary = $"Salary advance for {adv.Employee.FirstName} {adv.Employee.LastName}",
                    grossAmount = Round(adv.Amount), netPayableAmount = Round(adv.Amount), statutoryLiabilitiesAmount = 0m, recoveriesAmount = 0m,
                    notes = adv.Reason, recoveryMonth = adv.RecoveryMonth,
                    employee = EmployeeInfo(adv.Employee)
                };
                await EnqueueAsync(companyId, key, AdvanceEvent, "Advance", adv.Id, reference, company.Currency,
                    Round(adv.Amount), Round(adv.Amount), 0m, 0m, payload, ct);
            }
            catch (Exception ex) { _logger.LogError(ex, "Finance publish failed for advance {Id}; HRM operation unaffected.", advanceId); }
        }

        public async Task PublishLoanIssuedAsync(int loanId, CancellationToken ct = default)
        {
            try
            {
                var loan = await _db.Loans.IgnoreQueryFilters().Include(l => l.Employee).ThenInclude(e => e.Department)
                    .FirstOrDefaultAsync(l => l.Id == loanId, ct);
                if (loan is null) return;
                var companyId = await ResolveCompanyIdAsync(loan.Employee.CompanyId, ct);
                var key = $"{companyId}:{LoanEvent}:{loan.Id}:1";
                if (await _db.FinanceSyncEvents.IgnoreQueryFilters().AnyAsync(e => e.IdempotencyKey == key, ct)) return;
                var company = await _db.Companies.IgnoreQueryFilters().AsNoTracking().FirstAsync(c => c.Id == companyId, ct);
                var reference = $"LN-{loan.Id:D5}";
                var payload = new
                {
                    idempotencyKey = key, eventType = LoanEvent, hrmCompanyId = companyId, hrmSourceEntityId = loan.Id,
                    referenceCode = reference, currency = company.Currency,
                    summary = $"Employee loan for {loan.Employee.FirstName} {loan.Employee.LastName}",
                    grossAmount = Round(loan.LoanAmount), netPayableAmount = Round(loan.LoanAmount), statutoryLiabilitiesAmount = 0m, recoveriesAmount = 0m,
                    notes = loan.Notes, totalInstallments = loan.TotalInstallments, installmentAmount = Round(loan.InstallmentAmount), issueDate = loan.IssueDate,
                    employee = EmployeeInfo(loan.Employee)
                };
                await EnqueueAsync(companyId, key, LoanEvent, "Loan", loan.Id, reference, company.Currency,
                    Round(loan.LoanAmount), Round(loan.LoanAmount), 0m, 0m, payload, ct);
            }
            catch (Exception ex) { _logger.LogError(ex, "Finance publish failed for loan {Id}; HRM operation unaffected.", loanId); }
        }

        public async Task PublishSettlementFinalizedAsync(int settlementId, CancellationToken ct = default)
        {
            try
            {
                var s = await _db.Settlements.IgnoreQueryFilters().Include(x => x.Employee).ThenInclude(e => e.Department)
                    .FirstOrDefaultAsync(x => x.Id == settlementId, ct);
                if (s is null) return;
                var companyId = await ResolveCompanyIdAsync(s.Employee.CompanyId, ct);
                var key = $"{companyId}:{SettlementEvent}:{s.Id}:1";
                if (await _db.FinanceSyncEvents.IgnoreQueryFilters().AnyAsync(e => e.IdempotencyKey == key, ct)) return;
                var company = await _db.Companies.IgnoreQueryFilters().AsNoTracking().FirstAsync(c => c.Id == companyId, ct);
                var reference = $"ST-{s.Id:D5}";
                var earnings = s.GraduityAmount + s.LeaveEncashmentAmount + s.PendingSalary;
                var payload = new
                {
                    idempotencyKey = key, eventType = SettlementEvent, hrmCompanyId = companyId, hrmSourceEntityId = s.Id,
                    referenceCode = reference, currency = company.Currency,
                    summary = $"Final settlement ({s.SeparationType}) for {s.Employee.FirstName} {s.Employee.LastName}",
                    grossAmount = Round(earnings), netPayableAmount = Round(s.NetSettlement), statutoryLiabilitiesAmount = 0m,
                    recoveriesAmount = Round(s.OutstandingLoan + s.AdvanceRecovery),
                    notes = s.Notes, separationType = s.SeparationType, lastWorkingDate = s.LastWorkingDate,
                    gratuity = Round(s.GraduityAmount), leaveEncashment = Round(s.LeaveEncashmentAmount), pendingSalary = Round(s.PendingSalary),
                    outstandingLoan = Round(s.OutstandingLoan), advanceRecovery = Round(s.AdvanceRecovery), otherDeductions = Round(s.OtherDeductions),
                    employee = EmployeeInfo(s.Employee)
                };
                await EnqueueAsync(companyId, key, SettlementEvent, "Settlement", s.Id, reference, company.Currency,
                    Round(earnings), Round(s.NetSettlement), 0m, Round(s.OutstandingLoan + s.AdvanceRecovery), payload, ct);
            }
            catch (Exception ex) { _logger.LogError(ex, "Finance publish failed for settlement {Id}; HRM operation unaffected.", settlementId); }
        }

        // ───────────────────────── Status / admin ─────────────────────────
        public async Task<IntegrationStatusDto> GetStatusAsync(CancellationToken ct = default)
        {
            var companyId = await ResolveCompanyIdAsync(_currentUser.CompanyId, ct);
            var company = await _db.Companies.IgnoreQueryFilters().AsNoTracking().FirstAsync(c => c.Id == companyId, ct);
            var conn = await _db.IntegrationConnections.IgnoreQueryFilters().AsNoTracking()
                .FirstOrDefaultAsync(c => c.CompanyId == companyId && !c.IsDeleted, ct);
            var events = _db.FinanceSyncEvents.IgnoreQueryFilters().AsNoTracking().Where(e => e.CompanyId == companyId && !e.IsDeleted);
            var all = await events.Select(e => new { e.SyncStatus, e.GrossAmount, e.NetDisbursementAmount }).ToListAsync(ct);
            var recent = await events.OrderByDescending(e => e.Id).Take(25).ToListAsync(ct);

            return new IntegrationStatusDto
            {
                IsConnected = conn is { IsEnabled: true },
                Mode = conn is { IsEnabled: true } ? "Connected" : "Standalone",
                CompanyId = companyId,
                CompanyName = company.Name,
                Connection = conn is null ? null : MapConnection(conn),
                TotalEvents = all.Count,
                PendingEvents = all.Count(e => e.SyncStatus is "Pending" or "StandaloneRecorded"),
                SyncedEvents = all.Count(e => e.SyncStatus == "Synced"),
                DisbursedEvents = all.Count(e => e.SyncStatus == "DisbursedInErp"),
                FailedEvents = all.Count(e => e.SyncStatus == "Failed"),
                TotalGross = all.Sum(e => e.GrossAmount),
                TotalNetDisbursement = all.Sum(e => e.NetDisbursementAmount),
                RecentEvents = recent.Select(MapEvent).ToList()
            };
        }

        public async Task<IntegrationConnectionDto> UpdateConnectionAsync(UpdateConnectionDto dto, CancellationToken ct = default)
        {
            var companyId = await ResolveCompanyIdAsync(_currentUser.CompanyId, ct);
            var conn = await _db.IntegrationConnections.IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.CompanyId == companyId && !c.IsDeleted, ct)
                ?? throw new NotFoundException("This company is running standalone; there is no ERP connection to update.");
            if (dto.IsEnabled.HasValue) conn.IsEnabled = dto.IsEnabled.Value;
            if (dto.AutoPushFinances.HasValue) conn.AutoPushFinances = dto.AutoPushFinances.Value;
            await _db.SaveChangesAsync(ct);
            return MapConnection(conn);
        }

        public async Task<PushPendingResultDto> PushPendingAsync(CancellationToken ct = default)
        {
            var result = new PushPendingResultDto();
            var companyId = await ResolveCompanyIdAsync(_currentUser.CompanyId, ct);
            var conn = await _db.IntegrationConnections.IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.CompanyId == companyId && !c.IsDeleted && c.IsEnabled, ct);
            if (conn is null) return result;

            result.BackfilledEvents = await BackfillMissingEventsAsync(companyId, ct);

            var pending = await _db.FinanceSyncEvents.IgnoreQueryFilters()
                .Where(e => e.CompanyId == companyId && !e.IsDeleted && (e.SyncStatus == "Pending" || e.SyncStatus == "StandaloneRecorded" || e.SyncStatus == "Failed"))
                .OrderBy(e => e.Id).ToListAsync(ct);
            foreach (var ev in pending)
            {
                result.Attempted++;
                ev.IntegrationConnectionId = conn.Id;
                if (await PushAsync(ev, conn, ct)) result.Succeeded++; else result.Failed++;
            }
            conn.LastSyncAt = DateTime.UtcNow;
            conn.LastSyncStatus = result.Failed == 0 ? "Synced" : "PartiallyFailed";
            await _db.SaveChangesAsync(ct);
            return result;
        }

        public async Task<List<string>> GetEventPayloadsAsync(CancellationToken ct = default)
        {
            var companyId = await ResolveCompanyIdAsync(_currentUser.CompanyId, ct);
            await BackfillMissingEventsAsync(companyId, ct);
            return await _db.FinanceSyncEvents.IgnoreQueryFilters().AsNoTracking()
                .Where(e => e.CompanyId == companyId && !e.IsDeleted)
                .OrderBy(e => e.Id).Select(e => e.PayloadJson).ToListAsync(ct);
        }

        public async Task ApplyDisbursementStatusAsync(DisbursementStatusDto dto, CancellationToken ct = default)
        {
            var companyId = await ResolveCompanyIdAsync(_currentUser.CompanyId, ct);
            var ev = await _db.FinanceSyncEvents.IgnoreQueryFilters()
                .FirstOrDefaultAsync(e => e.CompanyId == companyId && e.IdempotencyKey == dto.IdempotencyKey && !e.IsDeleted, ct)
                ?? throw new NotFoundException(nameof(FinanceSyncEvent), dto.IdempotencyKey);

            var disbursed = string.Equals(dto.PaymentStatus, "Disbursed", StringComparison.OrdinalIgnoreCase)
                            || string.Equals(dto.PaymentStatus, "DisbursedAndReconciled", StringComparison.OrdinalIgnoreCase);
            ev.ExternalVoucherNumber = dto.ExternalVoucherNumber ?? ev.ExternalVoucherNumber;
            ev.ExternalDisbursementRef = dto.ExternalDisbursementRef ?? ev.ExternalDisbursementRef;
            ev.ExternalPaymentStatus = dto.PaymentStatus;
            ev.ExternalChequeOrBankRef = dto.ChequeOrBankRef ?? ev.ExternalChequeOrBankRef;
            if (disbursed)
            {
                ev.SyncStatus = "DisbursedInErp";
                ev.DisbursedAt = dto.DisbursedAt ?? DateTime.UtcNow;
            }
            else if (ev.SyncStatus is "Pending" or "StandaloneRecorded" or "Failed") ev.SyncStatus = "Synced";
            await ApplyToSourceAsync(ev, disbursed ? "Disbursed" : "Synced", ct);
            await _db.SaveChangesAsync(ct);
        }

        // ───────────────────────── Internals ─────────────────────────
        private async Task EnqueueAsync(int companyId, string key, string eventType, string sourceType, int sourceId, string reference,
            string currency, decimal gross, decimal net, decimal statutory, decimal recoveries, object payload, CancellationToken ct)
        {
            var ev = new FinanceSyncEvent
            {
                CompanyId = companyId, IdempotencyKey = key, EventType = eventType, SourceEntityType = sourceType, SourceEntityId = sourceId,
                ReferenceCode = reference, Currency = currency, GrossAmount = gross, NetDisbursementAmount = net,
                StatutoryLiabilitiesAmount = statutory, RecoveriesAmount = recoveries,
                PayloadJson = JsonSerializer.Serialize(payload, Json), SyncStatus = "StandaloneRecorded"
            };

            var conn = await _db.IntegrationConnections.IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.CompanyId == companyId && !c.IsDeleted && c.IsEnabled, ct);
            await _db.FinanceSyncEvents.AddAsync(ev, ct);

            if (conn is null)
            {
                await _db.SaveChangesAsync(ct);
                await ApplyToSourceAsync(ev, "Standalone", ct);
                await _db.SaveChangesAsync(ct);
                return;
            }

            ev.IntegrationConnectionId = conn.Id;
            ev.SyncStatus = "Pending";
            await _db.SaveChangesAsync(ct);
            if (conn.AutoPushFinances) await PushAsync(ev, conn, ct);
            else await ApplyToSourceAsync(ev, "Pending", ct);
            await _db.SaveChangesAsync(ct);
        }

        private async Task<bool> PushAsync(FinanceSyncEvent ev, IntegrationConnection conn, CancellationToken ct)
        {
            ev.AttemptCount++;
            try
            {
                var url = conn.BaseApiUrl.TrimEnd('/') + conn.WebhookEndpointPath;
                var ts = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
                var sig = Sign(conn.SharedSecret, ts, ev.PayloadJson);
                using var req = new HttpRequestMessage(HttpMethod.Post, url)
                {
                    Content = new StringContent(ev.PayloadJson, Encoding.UTF8, "application/json")
                };
                req.Headers.Add("X-Hrm-Product", conn.TargetProduct);
                req.Headers.Add("X-Hrm-External-TenantId", conn.ExternalTenantId);
                req.Headers.Add("X-Hrm-CompanyId", conn.CompanyId.ToString());
                req.Headers.Add("X-Hrm-Timestamp", ts);
                req.Headers.Add("X-Hrm-Signature", sig);

                using var resp = await Http.SendAsync(req, ct);
                var body = await resp.Content.ReadAsStringAsync(ct);
                if (!resp.IsSuccessStatusCode)
                {
                    ev.SyncStatus = "Pending";
                    ev.LastError = Truncate($"ERP responded {(int)resp.StatusCode}: {body}", 1000);
                    conn.LastSyncError = ev.LastError;
                    conn.LastSyncStatus = "Failed";
                    await ApplyToSourceAsync(ev, "Pending", ct);
                    await _db.SaveChangesAsync(ct);
                    return false;
                }

                using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                var root = doc.RootElement;
                ev.ExternalVoucherNumber = Str(root, "voucherNumber") ?? ev.ExternalVoucherNumber;
                ev.ExternalDisbursementRef = Str(root, "arfNumber") ?? Str(root, "disbursementRef") ?? ev.ExternalDisbursementRef;
                ev.ExternalPaymentStatus = Str(root, "paymentStatus") ?? ev.ExternalPaymentStatus;
                ev.ExternalChequeOrBankRef = Str(root, "paymentReference") ?? ev.ExternalChequeOrBankRef;
                ev.SyncStatus = string.Equals(ev.ExternalPaymentStatus, "DisbursedAndReconciled", StringComparison.OrdinalIgnoreCase) ? "DisbursedInErp" : "Synced";
                ev.SyncedAt = DateTime.UtcNow;
                ev.LastError = null;
                conn.LastSyncAt = DateTime.UtcNow;
                conn.LastSyncStatus = "Synced";
                conn.LastSyncError = null;
                await ApplyToSourceAsync(ev, ev.SyncStatus == "DisbursedInErp" ? "Disbursed" : "Synced", ct);
                await _db.SaveChangesAsync(ct);
                return true;
            }
            catch (Exception ex)
            {
                // ERP offline / unreachable: keep the event for a later retry, HRM keeps working.
                ev.SyncStatus = "Pending";
                ev.LastError = Truncate(ex.Message, 1000);
                conn.LastSyncError = ev.LastError;
                conn.LastSyncStatus = "Offline";
                _logger.LogWarning(ex, "ERP push failed for {Key}; queued for retry.", ev.IdempotencyKey);
                try
                {
                    await ApplyToSourceAsync(ev, "Pending", ct);
                    await _db.SaveChangesAsync(ct);
                }
                catch (Exception inner) { _logger.LogError(inner, "Could not persist retry state for {Key}.", ev.IdempotencyKey); }
                return false;
            }
        }

        private async Task ApplyToSourceAsync(FinanceSyncEvent ev, string status, CancellationToken ct)
        {
            var paymentRef = ev.ExternalChequeOrBankRef;
            switch (ev.SourceEntityType)
            {
                case "PayrollRun":
                    var run = await _db.PayrollRuns.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == ev.SourceEntityId, ct);
                    if (run != null) { run.ErpSyncStatus = status; run.ErpVoucherNumber = ev.ExternalVoucherNumber; run.ErpDisbursementRef = ev.ExternalDisbursementRef; run.ErpPaymentReference = paymentRef; }
                    break;
                case "Advance":
                    var adv = await _db.Advances.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == ev.SourceEntityId, ct);
                    if (adv != null) { adv.ErpSyncStatus = status; adv.ErpVoucherNumber = ev.ExternalVoucherNumber; adv.ErpDisbursementRef = ev.ExternalDisbursementRef; adv.ErpPaymentReference = paymentRef; }
                    break;
                case "Loan":
                    var loan = await _db.Loans.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == ev.SourceEntityId, ct);
                    if (loan != null) { loan.ErpSyncStatus = status; loan.ErpVoucherNumber = ev.ExternalVoucherNumber; loan.ErpDisbursementRef = ev.ExternalDisbursementRef; loan.ErpPaymentReference = paymentRef; }
                    break;
                case "Settlement":
                    var st = await _db.Settlements.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == ev.SourceEntityId, ct);
                    if (st != null) { st.ErpSyncStatus = status; st.ErpVoucherNumber = ev.ExternalVoucherNumber; st.ErpDisbursementRef = ev.ExternalDisbursementRef; st.ErpPaymentReference = paymentRef; }
                    break;
            }
        }

        /// <summary>Creates outbox rows for any finalized run / approved advance / issued loan / final settlement that has none yet.</summary>
        private async Task<int> BackfillMissingEventsAsync(int companyId, CancellationToken ct)
        {
            var created = 0;
            var existing = (await _db.FinanceSyncEvents.IgnoreQueryFilters().AsNoTracking()
                .Where(e => e.CompanyId == companyId).Select(e => e.IdempotencyKey).ToListAsync(ct)).ToHashSet();

            foreach (var id in await _db.PayrollRuns.IgnoreQueryFilters().AsNoTracking()
                .Where(r => r.CompanyId == companyId && !r.IsDeleted && r.Status == PayrollRunStatus.Final).Select(r => r.Id).ToListAsync(ct))
                if (!existing.Contains($"{companyId}:{PayrollEvent}:{id}:1")) { await PublishPayrollRunFinalizedAsync(id, ct); created++; }

            foreach (var id in await _db.Advances.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.Employee.CompanyId == companyId && !a.IsDeleted && (a.Status == AdvanceStatus.Approved || a.Status == AdvanceStatus.Recovered)).Select(a => a.Id).ToListAsync(ct))
                if (!existing.Contains($"{companyId}:{AdvanceEvent}:{id}:1")) { await PublishAdvanceApprovedAsync(id, ct); created++; }

            foreach (var id in await _db.Loans.IgnoreQueryFilters().AsNoTracking()
                .Where(l => l.Employee.CompanyId == companyId && !l.IsDeleted).Select(l => l.Id).ToListAsync(ct))
                if (!existing.Contains($"{companyId}:{LoanEvent}:{id}:1")) { await PublishLoanIssuedAsync(id, ct); created++; }

            foreach (var id in await _db.Settlements.IgnoreQueryFilters().AsNoTracking()
                .Where(s => s.Employee.CompanyId == companyId && !s.IsDeleted && s.IsFinal).Select(s => s.Id).ToListAsync(ct))
                if (!existing.Contains($"{companyId}:{SettlementEvent}:{id}:1")) { await PublishSettlementFinalizedAsync(id, ct); created++; }

            return created;
        }

        private async Task<int> ResolveCompanyIdAsync(int? preferred, CancellationToken ct)
        {
            if (preferred is int p && p > 0) return p;
            var scoped = _currentUser.CompanyId;
            if (scoped is int s && s > 0) return s;
            return await _db.Companies.IgnoreQueryFilters().Where(c => !c.IsDeleted).OrderBy(c => c.Id).Select(c => c.Id).FirstAsync(ct);
        }

        public static string Sign(string secret, string timestamp, string body)
        {
            using var h = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
            return Convert.ToHexString(h.ComputeHash(Encoding.UTF8.GetBytes($"{timestamp}.{body}"))).ToLowerInvariant();
        }

        private static object EmployeeInfo(Employee e) => new
        {
            employeeCode = e.EmployeeCode,
            name = $"{e.FirstName} {e.LastName}".Trim(),
            email = e.PersonalEmail,
            externalKey = e.ExternalEmployeeKey,
            department = e.Department?.Name,
            bankDetails = string.Join(" | ", new[] { e.BankName, e.BankAccountNumber, e.IBAN }.Where(x => !string.IsNullOrWhiteSpace(x)))
        };

        private static string? Str(JsonElement root, string name) =>
            root.ValueKind == JsonValueKind.Object && root.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

        private static decimal Round(decimal v) => Math.Round(v, 2, MidpointRounding.AwayFromZero);
        private static string Truncate(string s, int max) => s.Length <= max ? s : s[..max];

        internal static IntegrationConnectionDto MapConnection(IntegrationConnection c) => new()
        {
            Id = c.Id, CompanyId = c.CompanyId, TargetProduct = c.TargetProduct, ExternalTenantId = c.ExternalTenantId,
            ExternalCompanyName = c.ExternalCompanyName, BaseApiUrl = c.BaseApiUrl, ReturnPortalUrl = c.ReturnPortalUrl,
            IsEnabled = c.IsEnabled, AutoPushFinances = c.AutoPushFinances, LastConnectedAt = c.LastConnectedAt,
            LastSyncAt = c.LastSyncAt, LastSyncStatus = c.LastSyncStatus, LastSyncError = c.LastSyncError
        };

        internal static FinanceSyncEventDto MapEvent(FinanceSyncEvent e) => new()
        {
            Id = e.Id, IdempotencyKey = e.IdempotencyKey, EventType = e.EventType, ReferenceCode = e.ReferenceCode, Currency = e.Currency,
            GrossAmount = e.GrossAmount, NetDisbursementAmount = e.NetDisbursementAmount,
            StatutoryLiabilitiesAmount = e.StatutoryLiabilitiesAmount, RecoveriesAmount = e.RecoveriesAmount,
            SyncStatus = e.SyncStatus, ExternalVoucherNumber = e.ExternalVoucherNumber, ExternalDisbursementRef = e.ExternalDisbursementRef,
            ExternalPaymentStatus = e.ExternalPaymentStatus, ExternalChequeOrBankRef = e.ExternalChequeOrBankRef,
            CreatedAt = e.CreatedAt, SyncedAt = e.SyncedAt, DisbursedAt = e.DisbursedAt, AttemptCount = e.AttemptCount, LastError = e.LastError
        };
    }
}