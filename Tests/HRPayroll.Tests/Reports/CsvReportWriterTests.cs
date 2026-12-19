using System.Text;
using Application.Reports;

namespace HRPayroll.Tests.Reports
{
    public class CsvReportWriterTests
    {
        private static string DecodeWithoutBom(byte[] bytes) =>
            Encoding.UTF8.GetString(bytes, 3, bytes.Length - 3);

        [Fact]
        public void Write_EmitsUtf8Bom()
        {
            var table = new ReportTable
            {
                Key = "t",
                Title = "T",
                Columns = new() { new("a", "A", ReportColumnKind.Text) },
                Rows = new()
            };

            var bytes = CsvReportWriter.Write(table);
            Assert.True(bytes.Length >= 3);
            Assert.Equal(0xEF, bytes[0]);
            Assert.Equal(0xBB, bytes[1]);
            Assert.Equal(0xBF, bytes[2]);
        }

        [Fact]
        public void Write_QuotesCommaField()
        {
            var table = new ReportTable
            {
                Key = "t",
                Title = "T",
                Columns = new() { new("name", "Name", ReportColumnKind.Text) },
                Rows = new() { new object?[] { "Smith, John" } }
            };

            var csv = DecodeWithoutBom(CsvReportWriter.Write(table));
            Assert.Contains("\"Smith, John\"", csv);
        }

        [Fact]
        public void Write_DoublesEmbeddedQuotes()
        {
            var table = new ReportTable
            {
                Key = "t",
                Title = "T",
                Columns = new() { new("note", "Note", ReportColumnKind.Text) },
                Rows = new() { new object?[] { "He said \"Approved\"" } }
            };

            var csv = DecodeWithoutBom(CsvReportWriter.Write(table));
            Assert.Contains("\"He said \"\"Approved\"\"\"", csv);
        }

        [Fact]
        public void Write_QuotesFieldWithNewlines()
        {
            var table = new ReportTable
            {
                Key = "t",
                Title = "T",
                Columns = new() { new("note", "Note", ReportColumnKind.Text) },
                Rows = new() { new object?[] { "Line1\nLine2" } }
            };

            var csv = DecodeWithoutBom(CsvReportWriter.Write(table));
            Assert.Contains("\"Line1\nLine2\"", csv);
        }

        [Fact]
        public void Write_FormatsMoneyInvariantToTwoDecimals()
        {
            var table = new ReportTable
            {
                Key = "t",
                Title = "T",
                Columns = new() { new("amt", "Amount", ReportColumnKind.Money) },
                Rows = new() { new object?[] { 1234.5m } }
            };

            var csv = DecodeWithoutBom(CsvReportWriter.Write(table));
            Assert.Contains("1234.50", csv);
        }

        [Fact]
        public void Write_AppendsTotalsRowLast()
        {
            var table = new ReportTable
            {
                Key = "t",
                Title = "T",
                Columns = new()
                {
                    new("name", "Name", ReportColumnKind.Text),
                    new("amt", "Amount", ReportColumnKind.Money)
                },
                Rows = new() { new object?[] { "Row 1", 500m } },
                Totals = new object?[] { "TOTAL", 500m }
            };

            var lines = DecodeWithoutBom(CsvReportWriter.Write(table))
                .Replace("\r\n", "\n")
                .TrimEnd('\n')
                .Split('\n');

            Assert.Equal(3, lines.Length);
            Assert.Equal("Name,Amount", lines[0]);
            Assert.Equal("Row 1,500.00", lines[1]);
            Assert.Equal("TOTAL,500.00", lines[2]);
        }
    }
}
