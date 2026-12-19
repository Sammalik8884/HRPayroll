using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Infrastructure.Services.Pdf
{
    public static class PdfComponents
    {
        public static void ComposeCompanyHeader(
            IContainer container,
            string companyName,
            string? address,
            string title,
            string? subtitle = null)
        {
            container.Column(col =>
            {
                col.Item().Row(row =>
                {
                    row.RelativeItem().Column(left =>
                    {
                        left.Item().Text(companyName).FontSize(14).Bold();
                        if (!string.IsNullOrWhiteSpace(address))
                        {
                            left.Item().Text(address).FontSize(8.5f).FontColor(Colors.Grey.Darken1);
                        }
                    });

                    row.ConstantItem(260).AlignRight().Column(right =>
                    {
                        right.Item().Text(title).FontSize(13).Bold();
                        if (!string.IsNullOrWhiteSpace(subtitle))
                        {
                            right.Item().Text(subtitle).FontSize(9).FontColor(Colors.Grey.Darken2);
                        }
                        right.Item().Text($"Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC")
                            .FontSize(7.5f).FontColor(Colors.Grey.Medium);
                    });
                });

                col.Item().PaddingTop(4).LineHorizontal(1).LineColor(Colors.Grey.Lighten1);
            });
        }
    }
}
