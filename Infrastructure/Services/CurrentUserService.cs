using Domain.Interfaces;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;


namespace Infrastructure.Services
{
    public class CurrentUserService : ICurrentUserService
    {
        private sealed record ScopeState(int CompanyId, string? Actor);
        private static readonly AsyncLocal<ScopeState?> _scope = new();

        private readonly IHttpContextAccessor _httpContextAccessor;
        public CurrentUserService(IHttpContextAccessor httpContextAccessor) {

           _httpContextAccessor = httpContextAccessor;
        }

        private string? ScopedActor => _scope.Value?.Actor;

        public string UserId =>
            ScopedActor is { Length: > 0 } && string.IsNullOrEmpty(_httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value)
                ? ScopedActor
                : _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? string.Empty;
        public string UserName => _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Name)?.Value ?? ScopedActor ?? string.Empty;
        public string Email => _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;
        public bool IsAuthenticated => (_httpContextAccessor.HttpContext?.User?.Identity?.IsAuthenticated ?? false) || _scope.Value != null;

        /// <summary>Connector scope wins over the JWT claim; null when the caller is an unscoped standalone user.</summary>
        public int? CompanyId
        {
            get
            {
                if (_scope.Value is { } s) return s.CompanyId;
                var claim = _httpContextAccessor.HttpContext?.User?.FindFirst("company_id")?.Value;
                return int.TryParse(claim, out var id) && id > 0 ? id : null;
            }
        }

        public IDisposable BeginCompanyScope(int companyId, string? actorIdentifier = null)
        {
            var previous = _scope.Value;
            _scope.Value = new ScopeState(companyId, actorIdentifier);
            return new Restore(previous);
        }

        private sealed class Restore : IDisposable
        {
            private readonly ScopeState? _previous;
            private bool _done;
            public Restore(ScopeState? previous) => _previous = previous;
            public void Dispose()
            {
                if (_done) return;
                _done = true;
                _scope.Value = _previous;
            }
        }
    }
}