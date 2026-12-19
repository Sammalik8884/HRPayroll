namespace Application.Interfaces
{
    /// <summary>
    /// Stages notification records onto the current DbContext unit of work without issuing an extra SaveChanges call.
    /// </summary>
    public interface INotificationService
    {
        Task QueueForUserAsync(
            int userId,
            string title,
            string message,
            string type = "Info",
            string? link = null,
            CancellationToken ct = default);

        Task QueueForEmployeeAsync(
            int employeeId,
            string title,
            string message,
            string type = "Info",
            string? link = null,
            CancellationToken ct = default);
    }
}
