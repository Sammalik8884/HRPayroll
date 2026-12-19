namespace Application.Interfaces
{
    public interface IPermissionService
    {
        Task<HashSet<string>> GetPermissionsAsync(int userId, CancellationToken ct = default);
        Task<bool> HasPermissionAsync(int userId, string permission, CancellationToken ct = default);
        Task<List<string>> GetRolesAsync(int userId, CancellationToken ct = default);
        void Invalidate(int userId);
        void InvalidateAll();
    }
}
