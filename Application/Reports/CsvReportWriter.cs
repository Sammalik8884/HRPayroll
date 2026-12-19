using System.Globalization;
using System.Text;

namespace Application.Reports
{
    /// <summary>
    /// RFC 4180 CSV writer emitting UTF-8 with BOM and invariant decimal/date formatting.
    /// </summary>
    public static class CsvReportWriter
    {
        public static byte[] Write(ReportTable table)
        {
            var sb = new StringBuilder();

            sb.AppendLine(string.Join(",", table.Columns.Select(c => Quote(c.Header))));

            foreach (var row in table.Rows)
            {
                sb.AppendLine(FormatRow(table.Columns, row));
            }

            if (table.Totals is not null)
            {
                sb.AppendLine(FormatRow(table.Columns, table.Totals));
            }

            var utf8Bom = Encoding.UTF8.GetPreamble();
            var contentBytes = Encoding.UTF8.GetBytes(sb.ToString());
            var output = new byte[utf8Bom.Length + contentBytes.Length];
            Buffer.BlockCopy(utf8Bom, 0, output, 0, utf8Bom.Length);
            Buffer.BlockCopy(contentBytes, 0, output, utf8Bom.Length, contentBytes.Length);
            return output;
        }

        private static string FormatRow(IReadOnlyList<ReportColumn> cols, object?[] row)
        {
            var cells = new string[cols.Count];
            for (int i = 0; i < cols.Count; i++)
            {
                var val = i < row.Length ? row[i] : null;
                cells[i] = Quote(FormatCell(val, cols[i].Kind));
            }
            return string.Join(",", cells);
        }

        private static string FormatCell(object? val, ReportColumnKind kind)
        {
            if (val is null) return string.Empty;

            if (kind == ReportColumnKind.Money)
            {
                if (val is IFormattable fmt)
                    return fmt.ToString("0.00", CultureInfo.InvariantCulture);
            }

            if (kind == ReportColumnKind.Date)
            {
                if (val is DateTime dt) return dt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                if (val is DateOnly dOnly) return dOnly.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            }

            if (val is IFormattable formattable && kind == ReportColumnKind.Number)
                return formattable.ToString(null, CultureInfo.InvariantCulture);

            return Convert.ToString(val, CultureInfo.InvariantCulture) ?? string.Empty;
        }

        private static string Quote(string raw)
        {
            if (raw.Contains(',') || raw.Contains('"') || raw.Contains('\r') || raw.Contains('\n'))
            {
                return $"\"{raw.Replace("\"", "\"\"")}\"";
            }
            return raw;
        }
    }
}
