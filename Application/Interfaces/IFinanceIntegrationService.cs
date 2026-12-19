using Application.DTOs.Integration;

namespace Application.Interfaces
{
    /// <summary>
    /// Publishes HRM financial events (payroll, advances, loans, settlements) to a durable outbox and, when a connected
    /// product exists for the company, pushes them to it. Publish methods never throw: HRM must work standalone/offline.
    /// </summary>
    public interface IFinanceIntegrationService
    {
        Task PublishPayrollRunFinalizedAsync(int payrollRunId, CancellationToken ct = default);
        Task PublishAdvanceApprovedAsync(int advanceId, CancellationToken ct = default);
        Task PublishLoanIssuedAsync(int loanId, CancellationToken ct = default);
        Task PublishSettlementFinalizedAsync(int settlementId, CancellationToken ct = default);

        Task<IntegrationStatusDto> GetStatusAsync(CancellationToken ct = default);
        Task<IntegrationConnectionDto> UpdateConnectionAsync(UpdateConnectionDto dto, CancellationToken ct = default);
        Task<PushPendingResultDto> PushPendingAsync(CancellationToken ct = default);
        Task<List<string>> GetEventPayloadsAsync(CancellationToken ct = default);
        Task ApplyDisbursementStatusAsync(DisbursementStatusDto dto, CancellationToken ct = default);
    }
}