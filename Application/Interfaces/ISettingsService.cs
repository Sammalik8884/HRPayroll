namespace Application.Interfaces
{
    public interface ISettingsService
    {
        Task<string?> GetAsync(string key, CancellationToken ct = default);
        Task<decimal> GetDecimalAsync(string key, decimal defaultValue, CancellationToken ct = default);
        Task<int> GetIntAsync(string key, int defaultValue, CancellationToken ct = default);
        Task<bool> GetBoolAsync(string key, bool defaultValue, CancellationToken ct = default);
        Task<Dictionary<string, string>> GetAllAsync(CancellationToken ct = default);
        void Invalidate();
    }
}
