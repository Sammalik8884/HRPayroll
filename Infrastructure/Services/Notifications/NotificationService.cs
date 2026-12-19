using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Infrastructure.Services.Notifications
{
    public class NotificationService : INotificationService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ILogger<NotificationService> _logger;

        public NotificationService(HRPayrollDbContext db, ILogger<NotificationService> logger)
        {
            _db = db;
            _logger = logger;
        }

        public async Task QueueForUserAsync(
            int userId,
            string title,
            string message,
            string type = "Info",
            string? link = null,
            CancellationToken ct = default)
        {
            if (userId <= 0) return;

            try
            {
                var entity = new Notification
                {
                    UserId = userId,
                    Title = Truncate(title, 150),
                    Message = Truncate(message, 1000),
                    Type = Truncate(type, 30),
                    Link = link is null ? null : Truncate(link, 300),
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow
                };
                await _db.Notifications.AddAsync(entity, ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unable to queue notification for User {UserId}", userId);
            }
        }

        public async Task QueueForEmployeeAsync(
            int employeeId,
            string title,
            string message,
            string type = "Info",
            string? link = null,
            CancellationToken ct = default)
        {
            try
            {
                var userId = await _db.Employees
                    .AsNoTracking()
                    .Where(e => e.Id == employeeId)
                    .Select(e => e.UserId)
                    .FirstOrDefaultAsync(ct);

                if (userId.HasValue && userId.Value > 0)
                {
                    await QueueForUserAsync(userId.Value, title, message, type, link, ct);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unable to queue notification for Employee {EmployeeId}", employeeId);
            }
        }

        private static string Truncate(string value, int maxLen) =>
            value.Length <= maxLen ? value : value[..maxLen];
    }
}
