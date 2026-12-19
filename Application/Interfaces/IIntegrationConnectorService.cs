using Application.DTOs.Integration;
using Domain.Entities;

namespace Application.Interfaces
{
    /// <summary>Server-to-server connector used by suite products (mytecherp, fieldzenpro, ...). Every call is locked to ONE company.</summary>
    public interface IIntegrationConnectorService
    {
        Task<ProvisionResponseDto> ProvisionAsync(ProvisionRequestDto dto, CancellationToken ct = default);

        /// <summary>Validates product + company + timestamp (+-5 min) + HMAC signature. Throws UnauthorizedException on any mismatch.</summary>
        Task<IntegrationConnection> VerifySignatureAsync(string? product, string? companyId, string? timestamp, string? signature, string body, CancellationToken ct = default);

        Task<WorkforceSyncResultDto> SyncWorkforceAsync(int companyId, WorkforceSyncRequestDto dto, CancellationToken ct = default);
        Task<int> ApplyFieldInputsAsync(int companyId, FieldInputsRequestDto dto, CancellationToken ct = default);
        Task<object> CreateSsoTicketAsync(int companyId, SsoExchangeRequestDto dto, CancellationToken ct = default);
        Task<object> RedeemSsoTicketAsync(string ticket, CancellationToken ct = default);
        Task<ShowcaseResultDto> ExecuteShowcaseAsync(int companyId, ShowcaseRequestDto dto, CancellationToken ct = default);
    }
}