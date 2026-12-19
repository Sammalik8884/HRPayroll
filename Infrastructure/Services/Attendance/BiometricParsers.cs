using System.Globalization;
using System.Text;
using Application.DTOs.Attendance;
using Application.Exceptions;
using Application.Interfaces;
using OfficeOpenXml;

namespace Infrastructure.Services.Attendance
{
    public class BiometricParserFactory
    {
        private readonly IEnumerable<IBiometricParser> _parsers;

        public BiometricParserFactory(IEnumerable<IBiometricParser> parsers)
        {
            _parsers = parsers;
        }

        public IBiometricParser GetParser(string fileName)
        {
            var parser = _parsers.FirstOrDefault(p => p.CanParse(fileName));
            if (parser is null)
                throw new ValidationException("Unsupported biometric file format. Upload a .csv or .xlsx file.");
            return parser;
        }
    }

    internal static class BiometricParseHelper
    {
        private static readonly string[] DateFormats =
        {
            "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy", "dd-MM-yyyy", "MM-dd-yyyy",
            "yyyy/MM/dd", "d/M/yyyy", "M/d/yyyy"
        };

        public static bool TryParseDate(object? raw, out DateTime date)
        {
            switch (raw)
            {
                case DateTime dt:
                    date = dt.Date;
                    return true;
                case double oaDate when oaDate > 1:
                    date = DateTime.FromOADate(oaDate).Date;
                    return true;
            }

            var text = raw?.ToString()?.Trim();
            if (string.IsNullOrWhiteSpace(text))
            {
                date = default;
                return false;
            }

            if (DateTime.TryParseExact(text, DateFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var exact))
            {
                date = exact.Date;
                return true;
            }

            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed)
                || DateTime.TryParse(text, out parsed))
            {
                date = parsed.Date;
                return true;
            }

            date = default;
            return false;
        }

        public static TimeOnly? TryParseTime(object? raw)
        {
            switch (raw)
            {
                case null:
                    return null;
                case TimeOnly to:
                    return to;
                case TimeSpan ts:
                    return TimeOnly.FromTimeSpan(TimeSpan.FromMinutes(Math.Round(ts.TotalMinutes)));
                case DateTime dt:
                    return TimeOnly.FromDateTime(dt);
                case double oa when oa >= 0 && oa < 2:
                    var frac = oa - Math.Floor(oa);
                    return TimeOnly.FromDateTime(DateTime.FromOADate(frac));
            }

            var text = raw.ToString()?.Trim();
            if (string.IsNullOrWhiteSpace(text) || text == "-" || text == "--:--")
                return null;

            if (TimeOnly.TryParse(text, CultureInfo.InvariantCulture, out var t))
                return t;
            if (TimeOnly.TryParse(text, out t))
                return t;
            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, out var fullDt))
                return TimeOnly.FromDateTime(fullDt);

            return null;
        }

        public static (int CodeCol, int DateCol, int InCol, int OutCol, bool IsHeader) DetectColumns(IReadOnlyList<string> cells)
        {
            int codeCol = -1, dateCol = -1, inCol = -1, outCol = -1;
            for (int i = 0; i < cells.Count; i++)
            {
                var norm = new string(cells[i].Where(char.IsLetterOrDigit).ToArray()).ToLowerInvariant();
                if (codeCol < 0 && norm is "employeecode" or "empcode" or "code" or "empno" or "acno" or "employeeid" or "empid" or "no")
                    codeCol = i;
                else if (dateCol < 0 && norm is "date" or "attendancedate" or "punchdate")
                    dateCol = i;
                else if (inCol < 0 && norm is "timein" or "in" or "checkin" or "clockin" or "intime" or "starttime")
                    inCol = i;
                else if (outCol < 0 && norm is "timeout" or "out" or "checkout" or "clockout" or "outtime" or "endtime")
                    outCol = i;
            }

            if (codeCol >= 0 && dateCol >= 0)
                return (codeCol, dateCol, inCol, outCol, true);

            return (0, 1, 2, 3, false);
        }
    }

    public class GenericCsvParser : IBiometricParser
    {
        public bool CanParse(string fileName) =>
            fileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase)
            || fileName.EndsWith(".txt", StringComparison.OrdinalIgnoreCase);

        public async Task<BiometricParseResult> ParseAsync(Stream stream, string fileName, CancellationToken ct = default)
        {
            using var reader = new StreamReader(stream, Encoding.UTF8, detectEncodingFromByteOrderMarks: true, leaveOpen: true);
            var lines = new List<string>();
            string? line;
            while ((line = await reader.ReadLineAsync(ct)) is not null)
            {
                ct.ThrowIfCancellationRequested();
                if (!string.IsNullOrWhiteSpace(line))
                    lines.Add(line);
            }

            if (lines.Count == 0)
                throw new ValidationException("Uploaded CSV file is empty.");

            var firstCells = SplitCsvLine(lines[0]);
            var (codeCol, dateCol, inCol, outCol, isHeader) = BiometricParseHelper.DetectColumns(firstCells);

            var rows = new List<BiometricPunchRow>();
            var errors = new List<BiometricRowErrorDto>();

            int startRow = isHeader ? 1 : 0;
            for (int i = startRow; i < lines.Count; i++)
            {
                int rowNum = i + 1;
                var cols = SplitCsvLine(lines[i]);
                if (cols.Count <= Math.Max(codeCol, dateCol))
                {
                    errors.Add(new BiometricRowErrorDto { RowNumber = rowNum, Message = "Insufficient columns in row." });
                    continue;
                }

                var code = cols[codeCol].Trim();
                if (string.IsNullOrWhiteSpace(code))
                {
                    errors.Add(new BiometricRowErrorDto { RowNumber = rowNum, Message = "Missing employee code." });
                    continue;
                }

                if (!BiometricParseHelper.TryParseDate(cols[dateCol], out var date))
                {
                    errors.Add(new BiometricRowErrorDto { RowNumber = rowNum, EmployeeCode = code, Message = $"Invalid date '{cols[dateCol]}'." });
                    continue;
                }

                var timeIn = inCol >= 0 && inCol < cols.Count ? BiometricParseHelper.TryParseTime(cols[inCol]) : null;
                var timeOut = outCol >= 0 && outCol < cols.Count ? BiometricParseHelper.TryParseTime(cols[outCol]) : null;

                rows.Add(new BiometricPunchRow(rowNum, code, date, timeIn, timeOut));
            }

            return new BiometricParseResult(rows, errors);
        }

        private static List<string> SplitCsvLine(string line)
        {
            var result = new List<string>();
            var sb = new StringBuilder();
            bool inQuotes = false;

            for (int i = 0; i < line.Length; i++)
            {
                char c = line[i];
                if (c == '"')
                {
                    if (inQuotes && i + 1 < line.Length && line[i + 1] == '"')
                    {
                        sb.Append('"');
                        i++;
                    }
                    else
                    {
                        inQuotes = !inQuotes;
                    }
                }
                else if (c == ',' && !inQuotes)
                {
                    result.Add(sb.ToString());
                    sb.Clear();
                }
                else
                {
                    sb.Append(c);
                }
            }
            result.Add(sb.ToString());
            return result;
        }
    }

    public class ZKTecoExcelParser : IBiometricParser
    {
        public bool CanParse(string fileName) =>
            fileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase);

        public Task<BiometricParseResult> ParseAsync(Stream stream, string fileName, CancellationToken ct = default)
        {
            using var package = new ExcelPackage(stream);
            var ws = package.Workbook.Worksheets.FirstOrDefault()
                ?? throw new ValidationException("Uploaded Excel workbook has no worksheets.");

            if (ws.Dimension is null || ws.Dimension.Rows < 1)
                throw new ValidationException("Uploaded Excel sheet is empty.");

            int maxRow = ws.Dimension.End.Row;
            int maxCol = Math.Min(ws.Dimension.End.Column, 20);

            int headerRow = -1;
            var colsMap = (CodeCol: 0, DateCol: 1, InCol: 2, OutCol: 3, IsHeader: false);
            int scanLimit = Math.Min(5, maxRow);
            for (int r = 1; r <= scanLimit; r++)
            {
                var headerCells = Enumerable.Range(1, maxCol)
                    .Select(c => ws.Cells[r, c].Text ?? string.Empty)
                    .ToList();
                var detected = BiometricParseHelper.DetectColumns(headerCells);
                if (detected.IsHeader)
                {
                    headerRow = r;
                    colsMap = detected;
                    break;
                }
            }

            int dataStart = headerRow > 0 ? headerRow + 1 : 1;
            var rows = new List<BiometricPunchRow>();
            var errors = new List<BiometricRowErrorDto>();

            for (int r = dataStart; r <= maxRow; r++)
            {
                ct.ThrowIfCancellationRequested();
                bool rowEmpty = Enumerable.Range(1, maxCol).All(c => ws.Cells[r, c].Value is null);
                if (rowEmpty) continue;

                var code = ws.Cells[r, colsMap.CodeCol + 1].Text?.Trim() ?? string.Empty;
                if (string.IsNullOrWhiteSpace(code))
                {
                    errors.Add(new BiometricRowErrorDto { RowNumber = r, Message = "Missing employee code." });
                    continue;
                }

                var rawDate = ws.Cells[r, colsMap.DateCol + 1].Value ?? ws.Cells[r, colsMap.DateCol + 1].Text;
                if (!BiometricParseHelper.TryParseDate(rawDate, out var date))
                {
                    errors.Add(new BiometricRowErrorDto
                    {
                        RowNumber = r,
                        EmployeeCode = code,
                        Message = $"Invalid date '{ws.Cells[r, colsMap.DateCol + 1].Text}'."
                    });
                    continue;
                }

                var rawIn = colsMap.InCol >= 0 && colsMap.InCol < maxCol ? ws.Cells[r, colsMap.InCol + 1].Value ?? ws.Cells[r, colsMap.InCol + 1].Text : null;
                var rawOut = colsMap.OutCol >= 0 && colsMap.OutCol < maxCol ? ws.Cells[r, colsMap.OutCol + 1].Value ?? ws.Cells[r, colsMap.OutCol + 1].Text : null;

                rows.Add(new BiometricPunchRow(
                    r,
                    code,
                    date,
                    BiometricParseHelper.TryParseTime(rawIn),
                    BiometricParseHelper.TryParseTime(rawOut)));
            }

            return Task.FromResult(new BiometricParseResult(rows, errors));
        }
    }
}
