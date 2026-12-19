using System.Text.Json.Serialization;

namespace Application.Reports
{
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public enum ReportColumnKind
    {
        Text,
        Number,
        Money,
        Date
    }

    public sealed record ReportColumn(string Key, string Header, ReportColumnKind Kind);

    public sealed record ReportDefinition(
        string Key,
        string Title,
        string Category,
        string RequiredPermission,
        string[] Params);

    public sealed class ReportParameters
    {
        private int _page = 1;
        private int _pageSize = 50;

        public DateTime? Date { get; set; }
        public int? Year { get; set; }
        public int? Month { get; set; }
        public int? RunId { get; set; }
        public int? DepartmentId { get; set; }
        public string? Status { get; set; }

        public int Page
        {
            get => _page;
            set => _page = value < 1 ? 1 : value;
        }

        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = value < 1 ? 1 : (value > 100 ? 100 : value);
        }
    }

    public sealed class ReportTable
    {
        public string Key { get; init; } = string.Empty;
        public string Title { get; init; } = string.Empty;
        public string Subtitle { get; init; } = string.Empty;
        public List<ReportColumn> Columns { get; init; } = new();
        public List<object?[]> Rows { get; init; } = new();
        public object?[]? Totals { get; init; }
        public DateTime GeneratedAtUtc { get; init; } = DateTime.UtcNow;
    }

    public sealed class ReportPreviewDto
    {
        public string Key { get; init; } = string.Empty;
        public string Title { get; init; } = string.Empty;
        public string Subtitle { get; init; } = string.Empty;
        public List<ReportColumn> Columns { get; init; } = new();
        public List<object?[]> Rows { get; init; } = new();
        public object?[]? Totals { get; init; }
        public int TotalRows { get; init; }
        public int Page { get; init; }
        public int PageSize { get; init; }
        public int TotalPages { get; init; }
    }
}
