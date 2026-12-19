using System.Security.Claims;
using Application.Common;
using Application.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace HRPayroll.API.Attributes
{
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
    public class RequirePermissionAttribute : TypeFilterAttribute
    {
        public RequirePermissionAttribute(string permission)
            : base(typeof(PermissionFilter))
        {
            Arguments = new object[] { permission };
        }
    }

    public class PermissionFilter : IAsyncAuthorizationFilter
    {
        private readonly IPermissionService _permissionService;
        private readonly string _permission;

        public PermissionFilter(IPermissionService permissionService, string permission)
        {
            _permissionService = permissionService;
            _permission = permission;
        }

        public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
        {
            if (context.HttpContext.User.Identity?.IsAuthenticated != true)
            {
                context.Result = new UnauthorizedResult();
                return;
            }

            var userIdStr = context.HttpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out var userId))
            {
                context.Result = new UnauthorizedResult();
                return;
            }

            var allowed = await _permissionService.HasPermissionAsync(
                userId,
                _permission,
                context.HttpContext.RequestAborted);

            if (!allowed)
            {
                context.Result = new ObjectResult(ApiResponse.Fail($"Missing permission: {_permission}"))
                {
                    StatusCode = StatusCodes.Status403Forbidden
                };
            }
        }
    }
}
