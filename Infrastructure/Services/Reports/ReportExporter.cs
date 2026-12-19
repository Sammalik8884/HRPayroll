using System.Drawing;
using System.Globalization;
using Application.Interfaces;
using Application.Reports;
using Infrastructure.Services.Pdf;
using OfficeOpenXml;
using OfficeOpenXml.Style;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Infrastructure.Services.Reports
{
    public class ReportExporter : IReportExporter
    {
        public byte[] ExportExcel(ReportTable table)
        {
            using var package = new ExcelPackage();
            var sheetName = SanitizeSheetName(table.Title);
            var ws = package.Workbook.Worksheets.Add(sheetName);

            ws.Cells[1, 1].Value = table.Title;
            ws.Cells[1, 1].Style.Font.Bold = true;
            ws.Cells[1, 1].Style.Font.Size = 14;

            ws.Cells[2, 1].Value = $"{table.Subtitle} | Generated {table.GeneratedAtUtc:yyyy-MM-dd HH:mm} UTC";
            ws.Cells[2, 1].Style.Font.Size = 9;
            ws.Cells[2, 1].Style.Font.Color.SetColor(System.Drawing.Color.DimGray);

            const int headerRow = 4;
            for (int c = 0; c < table.Columns.Count; c++)
            {
                var cell = ws.Cells[headerRow, c + 1];
                cell.Value = table.Columns[c].Header;
                cell.Style.Font.Bold = true;
                cell.Style.Fill.PatternType = ExcelFillStyle.Solid;
                cell.Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(245, 224, 163));
                cell.Style.Border.Bottom.Style = ExcelBorderStyle.Thin;
            }

            ws.View.FreezePanes(headerRow + 1, 1);

            int rowIdx = headerRow + 1;
            foreach (var row in table.Rows)
            {
                WriteExcelRow(ws, rowIdx, table.Columns, row, isBold: false);
                rowIdx++;
            }

            if (table.Totals is not null)
            {
                WriteExcelRow(ws, rowIdx, table.Columns, table.Totals, isBold: true);
                ws.Cells[rowIdx, 1, rowIdx, table.Columns.Count].Style.Border.Top.Style = ExcelBorderStyle.Thin;
                ws.Cells[rowIdx, 1, rowIdx, table.Columns.Count].Style.Fill.PatternType = ExcelFillStyle.Solid;
                ws.Cells[rowIdx, 1, rowIdx, table.Columns.Count].Style.Fill.BackgroundColor.SetColor(System.Drawing.Color.FromArgb(245, 245, 240));
            }

            if (ws.Dimension is not null)
            {
                ws.Cells[ws.Dimension.Address].AutoFitColumns(10, 48);
            }

            return package.GetAsByteArray();
        }

        public byte[] ExportPdf(ReportTable table, string companyName, string? companyAddress)
        {
            bool landscape = table.Columns.Count > 7;
            var pageSize = landscape ? PageSizes.A4.Landscape() : PageSizes.A4;
            float cellFont = table.Columns.Count > 15 ? 6.5f : (table.Columns.Count > 10 ? 7.5f : 8.5f);

            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(pageSize);
                    page.Margin(22);
                    page.DefaultTextStyle(x => x.FontSize(cellFont).FontColor(Colors.Grey.Darken4));

                    page.Header().PaddingBottom(6).Element(c =>
                        PdfComponents.ComposeCompanyHeader(c, companyName, companyAddress, table.Title, table.Subtitle));

                    page.Content().Table(t =>
                    {
                        t.ColumnsDefinition(cols =>
                        {
                            foreach (var col in table.Columns)
                            {
                                float weight = col.Kind switch
                                {
                                    ReportColumnKind.Text => col.Header.Length <= 4 ? 0.6f : 1.6f,
                                    ReportColumnKind.Money => 1.15f,
                                    ReportColumnKind.Date => 1.0f,
                                    _ => 0.85f
                                };
                                cols.RelativeColumn(weight);
                            }
                        });

                        t.Header(h =>
                        {
                            foreach (var col in table.Columns)
                            {
                                var cell = h.Cell()
                                    .Background(Colors.Grey.Lighten3)
                                    .BorderBottom(1)
                                    .BorderColor(Colors.Grey.Medium)
                                    .Padding(3);

                                if (col.Kind is ReportColumnKind.Money or ReportColumnKind.Number)
                                    cell.AlignRight().Text(col.Header).Bold();
                                else
                                    cell.Text(col.Header).Bold();
                            }
                        });

                        foreach (var row in table.Rows)
                        {
                            for (int i = 0; i < table.Columns.Count; i++)
                            {
                                var col = table.Columns[i];
                                var val = i < row.Length ? row[i] : null;
                                var text = FormatPdfCell(val, col.Kind);
                                var cell = t.Cell()
                                    .BorderBottom(0.5f)
                                    .BorderColor(Colors.Grey.Lighten2)
                                    .Padding(2.5f);

                                if (col.Kind is ReportColumnKind.Money or ReportColumnKind.Number)
                                    cell.AlignRight().Text(text);
                                else
                                    cell.Text(text);
                            }
                        }

                        if (table.Totals is not null)
                        {
                            for (int i = 0; i < table.Columns.Count; i++)
                            {
                                var col = table.Columns[i];
                                var val = i < table.Totals.Length ? table.Totals[i] : null;
                                var text = FormatPdfCell(val, col.Kind);
                                var cell = t.Cell()
                                    .Background(Colors.Grey.Lighten4)
                                    .BorderTop(1)
                                    .BorderColor(Colors.Grey.Medium)
                                    .Padding(3);

                                if (col.Kind is ReportColumnKind.Money or ReportColumnKind.Number)
                                    cell.AlignRight().Text(text).Bold();
                                else
                                    cell.Text(text).Bold();
                            }
                        }
                    });

                    page.Footer().AlignCenter().Text(x =>
                    {
                        x.Span("Page ").FontSize(8).FontColor(Colors.Grey.Medium);
                        x.CurrentPageNumber().FontSize(8).FontColor(Colors.Grey.Medium);
                        x.Span(" of ").FontSize(8).FontColor(Colors.Grey.Medium);
                        x.TotalPages().FontSize(8).FontColor(Colors.Grey.Medium);
                    });
                });
            }).GeneratePdf();
        }

        private static void WriteExcelRow(
            ExcelWorksheet ws,
            int rowIdx,
            IReadOnlyList<ReportColumn> cols,
            object?[] values,
            bool isBold)
        {
            for (int c = 0; c < cols.Count; c++)
            {
                var col = cols[c];
                var val = c < values.Length ? values[c] : null;
                var cell = ws.Cells[rowIdx, c + 1];

                if (val is DateTime dt)
                {
                    cell.Value = dt;
                    cell.Style.Numberformat.Format = "yyyy-mm-dd";
                }
                else if (col.Kind == ReportColumnKind.Money && val is not null)
                {
                    cell.Value = Convert.ToDecimal(val, CultureInfo.InvariantCulture);
                    cell.Style.Numberformat.Format = "#,##0.00";
                }
                else
                {
                    cell.Value = val;
                }

                if (isBold) cell.Style.Font.Bold = true;
            }
        }

        private static string FormatPdfCell(object? val, ReportColumnKind kind)
        {
            if (val is null) return string.Empty;
            if (kind == ReportColumnKind.Money && val is IFormattable fmt)
                return fmt.ToString("N2", CultureInfo.InvariantCulture);
            if (kind == ReportColumnKind.Date && val is DateTime dt)
                return dt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            return Convert.ToString(val, CultureInfo.InvariantCulture) ?? string.Empty;
        }

        private static string SanitizeSheetName(string name)
        {
            var invalid = new HashSet<char>(new[] { ':', '\\', '/', '?', '*', '[', ']' });
            var cleaned = new string(name.Where(ch => !invalid.Contains(ch)).ToArray()).Trim();
            if (string.IsNullOrWhiteSpace(cleaned)) cleaned = "Report";
            return cleaned.Length > 31 ? cleaned[..31] : cleaned;
        }
    }
}
