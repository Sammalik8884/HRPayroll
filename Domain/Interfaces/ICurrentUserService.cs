using System;
using System.Collections.Generic;
using System.Text;

namespace Domain.Interfaces
{
    public interface ICurrentUserService
    {
        string UserId { get; }
        string UserName { get; }
        string Email { get; }
        bool IsAuthenticated { get; }
        /// <summary>Company the caller is locked to (JWT company_id claim or connector scope). Null = standalone / unscoped.</summary>
        int? CompanyId { get; }
        /// <summary>Locks all data access on the current async flow to one company (HMAC connector calls, background jobs).</summary>
        IDisposable BeginCompanyScope(int companyId, string? actorIdentifier = null);
    }
}
