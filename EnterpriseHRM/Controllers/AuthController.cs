using Application.Common;
using Application.DTOs.Auth;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Route ("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly ICurrentUserService _currentUserService;
        private readonly IWebHostEnvironment _env;
        public AuthController(IAuthService authService, ICurrentUserService currentUserService, IWebHostEnvironment env)
        {
            _authService = authService;
            _currentUserService = currentUserService;
            _env = env;
        }
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequestDto dto)
        {
            await _authService.RegisterAsync(dto);
            return Ok(ApiResponse.OkNoData("Registered successfully"));
        }
        [EnableRateLimiting("login")]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
        {
            var result = await _authService.LoginAsync(dto);
            return Ok(ApiResponse<LoginResponseDto>.Ok(result));
        }
        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> Me(CancellationToken ct)
        {
            var result = await _authService.GetCurrentUserAsync(ct);
            return Ok(ApiResponse<CurrentUserDto>.Ok(result));
        }
        [HttpPost("refresh")]
        public async Task<IActionResult> RefreshToken([FromBody]string token)
        {
            var result = await _authService.RefreshTokenAsync(token);
            return Ok(ApiResponse<LoginResponseDto>.Ok(result));
        }
        [Authorize]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout([FromBody] string token)
        {
            await _authService.LogoutAsync(token);
            return Ok(ApiResponse.OkNoData("Logged out successfully"));
        }

        [AllowAnonymous]
        [EnableRateLimiting("auth-reset")]
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequestDto dto, CancellationToken ct)
        {
            var result = await _authService.ForgotPasswordAsync(dto, _env.IsDevelopment(), ct);
            return Ok(ApiResponse<ForgotPasswordResponseDto>.Ok(result, result.Message));
        }

        [AllowAnonymous]
        [EnableRateLimiting("auth-reset")]
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetForgottenPasswordDto dto, CancellationToken ct)
        {
            await _authService.ResetPasswordAsync(dto, ct);
            return Ok(ApiResponse.OkNoData("Password has been reset successfully. You can now sign in."));
        }
    }
}
