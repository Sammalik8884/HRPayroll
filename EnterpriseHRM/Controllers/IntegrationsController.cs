using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Application.Common;
using Application.DTOs.Integration;
using Application.Exceptions;
using Application.Interfaces;
using Application.Security;
using Domain.Interfaces;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    /// <summary>
    /// Connector surface for suite products. Standalone HRM never needs it; connected products (mytecherp, fieldzenpro, ...)
    /// talk to ONE company each, authenticated by a per-company HMAC secret.
    /// </summary>
    [ApiController]
    [Route("api/integrations")]
    public class IntegrationsController : ControllerBase
    {
        private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };

        private readonly IFinanceIntegrationService _finance;
        private readonly IIntegrationConnectorService _connector;
        private readonly ICurrentUserService _currentUser;
        private readonly IConfiguration _config;

        public IntegrationsController(
            IFinanceIntegrationService finance,
            IIntegrationConnectorService connector,
            ICurrentUserService currentUser,
            IConfiguration config)
        {
            _finance = finance;
            _connector = connector;
            _currentUser = currentUser;
            _config = config;
        }

        // ───────── HRM admin UI (JWT) ─────────
        [Authorize]
        [RequirePermission(Permissions.PayrollView)]
        [HttpGet("status")]
        public async Task<IActionResult> Status(CancellationToken ct) =>
            Ok(ApiResponse<IntegrationStatusDto>.Ok(await _finance.GetStatusAsync(ct)));

        [Authorize]
        [RequirePermission(Permissions.PayrollFinalize)]
        [HttpPut("connection")]
        public async Task<IActionResult> UpdateConnection([FromBody] UpdateConnectionDto dto, CancellationToken ct) =>
            Ok(ApiResponse<IntegrationConnectionDto>.Ok(await _finance.UpdateConnectionAsync(dto, ct), "Connection updated."));

        [Authorize]
        [RequirePermission(Permissions.PayrollFinalize)]
        [HttpPost("push-pending")]
        public async Task<IActionResult> PushPending(CancellationToken ct) =>
            Ok(ApiResponse<PushPendingResultDto>.Ok(await _finance.PushPendingAsync(ct), "Finance sync finished."));

        // ───────── Bootstrap (shared key) ─────────
        [AllowAnonymous]
        [HttpPost("provision")]
        public async Task<IActionResult> Provision([FromBody] ProvisionRequestDto dto, CancellationToken ct)
        {
            var configured = _config["IntegrationSettings:BootstrapKey"];
            var supplied = Request.Headers["X-Integration-Bootstrap-Key"].ToString();
            if (string.IsNullOrWhiteSpace(configured) || string.IsNullOrWhiteSpace(supplied)
                || !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(configured), Encoding.UTF8.GetBytes(supplied)))
                throw new UnauthorizedException("Invalid bootstrap key.");

            return Ok(ApiResponse<ProvisionResponseDto>.Ok(await _connector.ProvisionAsync(dto, ct)));
        }

        // ───────── SSO redeem (one-time ticket) ─────────
        [AllowAnonymous]
        [HttpPost("sso/redeem")]
        public async Task<IActionResult> Redeem([FromBody] SsoTicketRedeemDto dto, CancellationToken ct) =>
            Ok(ApiResponse<object>.Ok(await _connector.RedeemSsoTicketAsync(dto.Ticket, ct)));

        // ───────── HMAC-signed, company-locked endpoints ─────────
        [AllowAnonymous]
        [HttpPost("sso/exchange")]
        public Task<IActionResult> SsoExchange(CancellationToken ct) =>
            Signed<SsoExchangeRequestDto>(ct, (cid, body) => _connector.CreateSsoTicketAsync(cid, body, ct));

        [AllowAnonymous]
        [HttpPost("workforce/sync")]
        public Task<IActionResult> WorkforceSync(CancellationToken ct) =>
            Signed<WorkforceSyncRequestDto>(ct, async (cid, body) => (object)await _connector.SyncWorkforceAsync(cid, body, ct));

        [AllowAnonymous]
        [HttpPost("field-inputs/push")]
        public Task<IActionResult> FieldInputs(CancellationToken ct) =>
            Signed<FieldInputsRequestDto>(ct, async (cid, body) => (object)new { applied = await _connector.ApplyFieldInputsAsync(cid, body, ct) });

        [AllowAnonymous]
        [HttpGet("finances/events")]
        public async Task<IActionResult> Events(CancellationToken ct)
        {
            var conn = await VerifyAsync(string.Empty, ct);
            using var _ = _currentUser.BeginCompanyScope(conn.CompanyId, $"{conn.TargetProduct}-connector");
            var payloads = await _finance.GetEventPayloadsAsync(ct);
            var events = payloads.Select(p => JsonSerializer.Deserialize<JsonElement>(p)).ToList();
            return Ok(ApiResponse<object>.Ok(events));
        }

        [AllowAnonymous]
        [HttpPost("disbursement-status")]
        public Task<IActionResult> Disbursement(CancellationToken ct) =>
            Signed<DisbursementStatusDto>(ct, async (cid, body) =>
            {
                await _finance.ApplyDisbursementStatusAsync(body, ct);
                return (object)new { updated = true };
            });

        [AllowAnonymous]
        [HttpPost("workflow/execute-showcase")]
        public Task<IActionResult> Showcase(CancellationToken ct) =>
            Signed<ShowcaseRequestDto>(ct, async (cid, body) => (object)await _connector.ExecuteShowcaseAsync(cid, body, ct));

        // ───────── helpers ─────────
        private async Task<Domain.Entities.IntegrationConnection> VerifyAsync(string body, CancellationToken ct) =>
            await _connector.VerifySignatureAsync(
                Request.Headers["X-Integration-Product"], Request.Headers["X-Integration-CompanyId"],
                Request.Headers["X-Integration-Timestamp"], Request.Headers["X-Integration-Signature"], body, ct);

        private async Task<IActionResult> Signed<T>(CancellationToken ct, Func<int, T, Task<object>> action) where T : new()
        {
            using var reader = new StreamReader(Request.Body, Encoding.UTF8, leaveOpen: true);
            var raw = await reader.ReadToEndAsync(ct);
            var conn = await VerifyAsync(raw, ct);
            T body;
            try { body = string.IsNullOrWhiteSpace(raw) ? new T() : JsonSerializer.Deserialize<T>(raw, Json) ?? new T(); }
            catch (JsonException) { throw new ValidationException("Malformed JSON body."); }

            using var scope = _currentUser.BeginCompanyScope(conn.CompanyId, $"{conn.TargetProduct}-connector");
            var data = await action(conn.CompanyId, body);
            return Ok(ApiResponse<object>.Ok(data));
        }
    }
}
