using Application.DTOs.Auth;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;

namespace Infrastructure.Services
{
    public class AuthService : IAuthService
    {
        private readonly IUnitOfWork _uow;
        private readonly IJwtService _jwt;
        private readonly IPasswordHasher _passwordHasher;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPermissionService _permissionService;
        private readonly ILogger<AuthService> _logger;

        public AuthService(
            IUnitOfWork uow,
            IJwtService jwtService,
            IPasswordHasher passwordHasher,
            ICurrentUserService currentUserService,
            IPermissionService permissionService,
            ILogger<AuthService> logger)
        {
            _logger = logger;
            _passwordHasher = passwordHasher;
            _uow = uow;
            _jwt = jwtService;
            _currentUserService = currentUserService;
            _permissionService = permissionService;
        }

        private async Task LoadActiveRolesAsync(User user)
        {
            var userRoles = await _uow.Repository<UserRole>().FindAsync(ur => ur.UserId == user.Id);
            if (userRoles.Count > 0)
            {
                var roleIds = userRoles.Select(ur => ur.RoleId).Distinct().ToList();
                await _uow.Repository<Role>().FindAsync(r => roleIds.Contains(r.Id) && r.IsActive);
            }
        }

        public async Task<LoginResponseDto> LoginAsync(LoginRequestDto dto)
        {
            var user = await _uow.Repository<User>().FirstOrDefaultAsync(x => x.Email == dto.Email);
            if (user == null)
                throw new NotFoundException("User", dto.Email);

            bool isValid = _passwordHasher.Verify(dto.Password, user.PasswordHash);
            if (!isValid)
                throw new UnauthorizedException("Invalid credentials");

            if (!user.IsActive)
                throw new UnauthorizedException("Account is suspended");

            await LoadActiveRolesAsync(user);

            var accesstoken = _jwt.GenerateAccessToken(user);
            var refreshToken = _jwt.GenerateRefreshToken();

            user.RefreshToken = _passwordHasher.Hash(refreshToken);
            user.RefreshTokenExpiry = DateTime.UtcNow.AddDays(7);

            _uow.Repository<User>().Update(user);
            await _uow.CommitAsync();

            return new LoginResponseDto
            {
                AccessToken = accesstoken,
                RefreshToken = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddMinutes(15),
                UserId = user.Id,
                FullName = user.FullName,
                Email = user.Email
            };
        }

        public async Task RegisterAsync(RegisterRequestDto dto)
        {
            var emailExist = await _uow.Repository<User>().AnyAsync(x => x.Email == dto.Email);
            if (emailExist)
                throw new ValidationException("Email already exist!!!", new List<string> { "Email already registered" });

            var user = new User
            {
                FullName = dto.FullName,
                Email = dto.Email,
                PasswordHash = _passwordHasher.Hash(dto.Password),
                IsActive = true
            };

            await _uow.Repository<User>().AddAsync(user);

            var employeeRole = await _uow.Repository<Role>().FirstOrDefaultAsync(r => r.Name == "Employee" && r.IsActive);
            if (employeeRole != null)
            {
                await _uow.Repository<UserRole>().AddAsync(new UserRole
                {
                    User = user,
                    RoleId = employeeRole.Id
                });
            }

            // Fresh DB bootstrap: if NO Admin UserRole exists yet, also make the first registered user Admin.
            var adminRole = await _uow.Repository<Role>().FirstOrDefaultAsync(r => r.Name == "Admin" && r.IsActive);
            if (adminRole != null)
            {
                var hasAnyAdmin = await _uow.Repository<UserRole>().AnyAsync(ur => ur.RoleId == adminRole.Id);
                if (!hasAnyAdmin)
                {
                    await _uow.Repository<UserRole>().AddAsync(new UserRole
                    {
                        User = user,
                        RoleId = adminRole.Id
                    });
                }
            }

            await _uow.CommitAsync();
        }

        public async Task<LoginResponseDto> RefreshTokenAsync(string refreshToken)
        {
            var candidates = await _uow.Repository<User>()
                .FindAsync(x => x.RefreshToken != null && x.RefreshTokenExpiry > DateTime.UtcNow);

            var user = candidates.FirstOrDefault(u => _passwordHasher.Verify(refreshToken, u.RefreshToken!));
            if (user == null)
                throw new UnauthorizedException("Invalid or expired refresh token");

            if (!user.IsActive)
                throw new UnauthorizedException("Account is suspended");

            await LoadActiveRolesAsync(user);

            var accessToken = _jwt.GenerateAccessToken(user);
            var newRefreshToken = _jwt.GenerateRefreshToken();

            user.RefreshToken = _passwordHasher.Hash(newRefreshToken);
            user.RefreshTokenExpiry = DateTime.UtcNow.AddDays(7);

            _uow.Repository<User>().Update(user);
            await _uow.CommitAsync();

            return new LoginResponseDto
            {
                FullName = user.FullName,
                UserId = user.Id,
                AccessToken = accessToken,
                RefreshToken = newRefreshToken,
                Email = user.Email,
                ExpiresAt = DateTime.UtcNow.AddMinutes(15)
            };
        }

        public async Task LogoutAsync(string refreshToken)
        {
            if (!int.TryParse(_currentUserService.UserId, out var userId))
                throw new UnauthorizedException("Invalid user context");

            var user = await _uow.Repository<User>().GetIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User", userId);

            user.RefreshToken = null;
            user.RefreshTokenExpiry = null;

            _uow.Repository<User>().Update(user);
            await _uow.CommitAsync();
        }

        public async Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordRequestDto dto, bool includeDevToken = false, CancellationToken ct = default)
        {
            const string message = "If an account exists for that email, a password reset link has been generated.";
            var normalizedEmail = dto.Email.Trim().ToLower();

            var user = await _uow.Repository<User>().FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail && u.IsActive, ct);
            if (user == null)
                return new ForgotPasswordResponseDto { Message = message };

            var rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
            var expiresAt = DateTime.UtcNow.AddMinutes(30);

            user.PasswordResetTokenHash = _passwordHasher.Hash(rawToken);
            user.PasswordResetTokenExpiry = expiresAt;

            _uow.Repository<User>().Update(user);
            await _uow.CommitAsync(ct);

            if (includeDevToken)
            {
                _logger.LogInformation("Development password reset token issued for {Email}, expires {ExpiresAtUtc}", user.Email, expiresAt);
                return new ForgotPasswordResponseDto { Message = message, ResetToken = rawToken, ExpiresAt = expiresAt };
            }

            return new ForgotPasswordResponseDto { Message = message };
        }

        public async Task ResetPasswordAsync(ResetForgottenPasswordDto dto, CancellationToken ct = default)
        {
            var normalizedEmail = dto.Email.Trim().ToLower();
            var user = await _uow.Repository<User>().FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail && u.IsActive, ct);

            var valid = user != null
                && !string.IsNullOrWhiteSpace(user.PasswordResetTokenHash)
                && user.PasswordResetTokenExpiry.HasValue
                && user.PasswordResetTokenExpiry.Value > DateTime.UtcNow
                && _passwordHasher.Verify(dto.Token.Trim(), user.PasswordResetTokenHash!);

            if (!valid || user == null)
                throw new ValidationException("Invalid or expired password reset token.");

            user.PasswordHash = _passwordHasher.Hash(dto.NewPassword);
            user.PasswordResetTokenHash = null;
            user.PasswordResetTokenExpiry = null;
            user.RefreshToken = null;
            user.RefreshTokenExpiry = null;

            _uow.Repository<User>().Update(user);
            await _uow.CommitAsync(ct);
        }

        public async Task<CurrentUserDto> GetCurrentUserAsync(CancellationToken ct = default)
        {
            if (!int.TryParse(_currentUserService.UserId, out var userId))
                throw new UnauthorizedException("Invalid user context");

            var user = await _uow.Repository<User>().GetIdAsync(userId, ct);
            if (user == null)
                throw new NotFoundException("User", userId);

            var roles = await _permissionService.GetRolesAsync(userId, ct);
            var permissions = (await _permissionService.GetPermissionsAsync(userId, ct)).OrderBy(p => p).ToList();

            return new CurrentUserDto
            {
                UserId = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                EmployeeId = user.EmployeeId,
                CompanyId = user.CompanyId,
                CompanyName = user.CompanyId.HasValue
                    ? (await _uow.Repository<Company>().GetIdAsync(user.CompanyId.Value, ct))?.Name
                    : null,
                Roles = roles,
                Permissions = permissions
            };
        }
    }
}
