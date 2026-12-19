using Application.Exceptions;
using Application.Interfaces;

namespace Infrastructure.Services.Storage
{
    public class LocalFileStorageService : IFileStorageService
    {
        private readonly string _rootPath;

        public LocalFileStorageService(string rootPath)
        {
            _rootPath = Path.GetFullPath(rootPath);
            Directory.CreateDirectory(_rootPath);
        }

        private string ResolveSafePath(string relativePath)
        {
            var cleaned = relativePath.Replace('\\', Path.DirectorySeparatorChar).Replace('/', Path.DirectorySeparatorChar).TrimStart(Path.DirectorySeparatorChar);
            var full = Path.GetFullPath(Path.Combine(_rootPath, cleaned));
            var rootPrefix = _rootPath.EndsWith(Path.DirectorySeparatorChar)
                ? _rootPath
                : _rootPath + Path.DirectorySeparatorChar;

            if (!full.StartsWith(rootPrefix, StringComparison.OrdinalIgnoreCase))
                throw new UnauthorizedException("Invalid file path.");

            return full;
        }

        public async Task<string> SaveAsync(Stream stream, string fileName, string folder, CancellationToken ct = default)
        {
            var safeFolder = string.Join(
                '/',
                folder.Split(new[] { '/', '\\' }, StringSplitOptions.RemoveEmptyEntries)
                    .Where(seg => seg != "." && seg != ".."));

            var ext = Path.GetExtension(fileName);
            var storedName = $"{Guid.NewGuid():N}{ext}";
            var relative = string.IsNullOrEmpty(safeFolder) ? storedName : $"{safeFolder}/{storedName}";
            var fullPath = ResolveSafePath(relative);

            Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
            await using var fs = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None);
            await stream.CopyToAsync(fs, ct);

            return relative;
        }

        public Task<Stream> OpenReadAsync(string storedPath, CancellationToken ct = default)
        {
            var fullPath = ResolveSafePath(storedPath);
            if (!File.Exists(fullPath))
                throw new NotFoundException("File not found on storage.");

            Stream stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.Read);
            return Task.FromResult(stream);
        }

        public Task DeleteAsync(string storedPath, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(storedPath))
                return Task.CompletedTask;

            var fullPath = ResolveSafePath(storedPath);
            if (File.Exists(fullPath))
                File.Delete(fullPath);

            return Task.CompletedTask;
        }

        public bool VerifyWritable()
        {
            try
            {
                Directory.CreateDirectory(_rootPath);
                var probe = Path.Combine(_rootPath, $".probe-{Guid.NewGuid():N}");
                File.WriteAllText(probe, "ok");
                File.Delete(probe);
                return true;
            }
            catch
            {
                return false;
            }
        }
    }

    public class AzureBlobStorageService : IFileStorageService
    {
        public Task<string> SaveAsync(Stream stream, string fileName, string folder, CancellationToken ct = default) =>
            throw new NotSupportedException("Azure Blob Storage is not configured in this offline build. Set FileStorage:Provider to Local.");

        public Task<Stream> OpenReadAsync(string storedPath, CancellationToken ct = default) =>
            throw new NotSupportedException("Azure Blob Storage is not configured in this offline build.");

        public Task DeleteAsync(string storedPath, CancellationToken ct = default) =>
            throw new NotSupportedException("Azure Blob Storage is not configured in this offline build.");

        public bool VerifyWritable() => false;
    }
}
