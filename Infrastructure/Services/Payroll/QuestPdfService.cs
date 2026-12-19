using System.Globalization;
using Application.DTOs.Payroll;
using Application.Interfaces;
using Domain.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Infrastructure.Services.Payroll
{
    public class QuestPdfService : IPdfService
    {
        public byte[] GeneratePayslipPdf(PayslipDto payslip)
        {
            var periodName = new DateTime(payslip.Year, payslip.Month, 1)
                .ToString("MMMM yyyy", CultureInfo.InvariantCulture);

            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(28);
                    page.DefaultTextStyle(x => x.FontSize(9.5f).FontColor(Colors.Grey.Darken4));

                    page.Header().Column(col =>
                    {
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(left =>
                            {
                                left.Item().Text(payslip.CompanyName).FontSize(16).Bold();
                                if (!string.IsNullOrWhiteSpace(payslip.CompanyAddress))
                                    left.Item().Text(payslip.CompanyAddress).FontSize(8.5f).FontColor(Colors.Grey.Darken1);
                            });

                            row.ConstantItem(170).AlignRight().Column(right =>
                            {
                                right.Item().Text("SALARY PAYSLIP").FontSize(13).Bold();
                                right.Item().Text(periodName).FontSize(10).SemiBold();
                                if (payslip.RunStatus != PayrollRunStatus.Final)
                                {
                                    right.Item().PaddingTop(2).Background(Colors.Amber.Lighten3).Padding(3)
                                        .Text("PROVISIONAL — DRAFT").FontSize(8.5f).Bold().FontColor(Colors.Amber.Darken4);
                                }
                            });
                        });

                        col.Item().PaddingVertical(6).LineHorizontal(1).LineColor(Colors.Grey.Lighten1);
                    });

                    page.Content().PaddingVertical(6).Column(col =>
                    {
                        col.Spacing(10);

                        // Employee & Attendance Summary
                        col.Item().Border(1).BorderColor(Colors.Grey.Lighten2).Padding(8).Row(row =>
                        {
                            row.RelativeItem().Column(c =>
                            {
                                c.Item().Text($"Employee: {payslip.EmployeeName} ({payslip.EmployeeCode})").SemiBold();
                                c.Item().Text($"Department: {payslip.DepartmentName}");
                                c.Item().Text($"Designation: {payslip.DesignationName} · Grade: {payslip.GradeName}");
                                if (!string.IsNullOrWhiteSpace(payslip.BankName) || !string.IsNullOrWhiteSpace(payslip.IBAN))
                                    c.Item().Text($"Bank: {payslip.BankName ?? "—"} · A/C: {payslip.BankAccountNumber ?? payslip.IBAN ?? "—"}");
                            });
                            row.ConstantItem(180).Column(c =>
                            {
                                c.Item().Text($"Present Days: {payslip.PresentDays:0.##}");
                                c.Item().Text($"Absent Days: {payslip.AbsentDays} (Effective: {payslip.EffectiveAbsentDays:0.##})");
                                c.Item().Text($"Late Days: {payslip.LateDays} (Deduct Days: {payslip.LateDeductionDays})");
                                c.Item().Text($"Payable OT Hours: {payslip.PayableOtHours:0.##}");
                            });
                        });

                        // Earnings & Deductions side by side
                        col.Item().Row(row =>
                        {
                            row.Spacing(12);
                            row.RelativeItem().Element(e => BuildLineTable(e, "Earnings", payslip.EarningsLines, "Gross Salary", payslip.GrossSalary));
                            row.RelativeItem().Element(e => BuildLineTable(e, "Deductions", payslip.DeductionLines, "Total Deductions", payslip.TotalDeductionsAndContributions));
                        });

                        if (payslip.LessFromGrossLines.Count > 0)
                        {
                            col.Item().Element(e => BuildLineTable(e, "Attendance Adjustments (Less from Gross)", payslip.LessFromGrossLines, null, 0m));
                        }

                        if (payslip.EmployerContributions.Count > 0)
                        {
                            col.Item().Element(e => BuildLineTable(e, "Employer Contributions (Informational)", payslip.EmployerContributions, null, 0m));
                        }

                        // Net Pay Banner
                        col.Item().Background(Colors.Grey.Lighten3).Border(1).BorderColor(Colors.Grey.Medium).Padding(10).Row(row =>
                        {
                            row.RelativeItem().Text("NET PAYABLE SALARY").FontSize(11).Bold();
                            row.ConstantItem(160).AlignRight().Text($"PKR {payslip.NetSalary:N2}").FontSize(12).Bold();
                        });

                        if (payslip.NetClampedToZero)
                        {
                            col.Item().Text("Note: Calculated deductions exceeded gross salary; net salary clamped to 0.00.")
                                .FontSize(8.5f).Italic().FontColor(Colors.Red.Darken2);
                        }
                    });

                    page.Footer().AlignCenter().Text(t =>
                    {
                        t.Span("Computer generated payslip · Page ").FontSize(8).FontColor(Colors.Grey.Medium);
                        t.CurrentPageNumber().FontSize(8).FontColor(Colors.Grey.Medium);
                    });
                });
            }).GeneratePdf();
        }

        public byte[] GenerateSettlementLetterPdf(SettlementDto settlement, string companyName, string? companyAddress)
        {
            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(36);
                    page.DefaultTextStyle(x => x.FontSize(10).FontColor(Colors.Grey.Darken4));

                    page.Header().Column(col =>
                    {
                        col.Item().Text(companyName).FontSize(16).Bold();
                        if (!string.IsNullOrWhiteSpace(companyAddress))
                            col.Item().Text(companyAddress).FontSize(9).FontColor(Colors.Grey.Darken1);
                        col.Item().PaddingTop(8).Text("FULL & FINAL SETTLEMENT STATEMENT").FontSize(13).Bold();
                        if (!settlement.IsFinal)
                            col.Item().Text("DRAFT PREVIEW — NOT FINALIZED").FontSize(9).Bold().FontColor(Colors.Amber.Darken4);
                        col.Item().PaddingVertical(6).LineHorizontal(1).LineColor(Colors.Grey.Lighten1);
                    });

                    page.Content().PaddingVertical(10).Column(col =>
                    {
                        col.Spacing(10);

                        col.Item().Border(1).BorderColor(Colors.Grey.Lighten2).Padding(10).Column(c =>
                        {
                            c.Item().Text($"Employee: {settlement.EmployeeName} ({settlement.EmployeeCode})").SemiBold();
                            c.Item().Text($"Department: {settlement.DepartmentName}");
                            c.Item().Text($"Separation Type: {settlement.SeparationType}");
                            c.Item().Text($"Last Working Date: {settlement.LastWorkingDate:dd MMM yyyy}");
                            c.Item().Text($"Settlement Date: {settlement.SettlementDate:dd MMM yyyy}");
                            c.Item().Text($"Years of Service: {settlement.YearsOfService:0.00} year(s)");
                        });

                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(cols =>
                            {
                                cols.RelativeColumn(3);
                                cols.RelativeColumn(1.5f);
                            });

                            AddSettlementRow(table, "Gratuity Amount", settlement.GratuityAmount);
                            AddSettlementRow(table, "Leave Encashment", settlement.LeaveEncashmentAmount);
                            AddSettlementRow(table, "Pending Salary", settlement.PendingSalary);
                            AddSettlementRow(table, "Less: Outstanding Loan Recovery", -settlement.OutstandingLoan);
                            AddSettlementRow(table, "Less: Salary Advance Recovery", -settlement.AdvanceRecovery);
                            AddSettlementRow(table, "Less: Other Deductions", -settlement.OtherDeductions);
                        });

                        col.Item().Background(Colors.Grey.Lighten3).Border(1).BorderColor(Colors.Grey.Medium).Padding(12).Row(r =>
                        {
                            r.RelativeItem().Text("NET FINAL SETTLEMENT").FontSize(12).Bold();
                            r.ConstantItem(160).AlignRight().Text($"PKR {settlement.NetSettlement:N2}").FontSize(12).Bold();
                        });

                        if (!string.IsNullOrWhiteSpace(settlement.Notes))
                            col.Item().Text($"Notes: {settlement.Notes}").FontSize(9).FontColor(Colors.Grey.Darken1);
                    });

                    page.Footer().AlignCenter().Text("Enterprise HRM — Full & Final Settlement")
                        .FontSize(8).FontColor(Colors.Grey.Medium);
                });
            }).GeneratePdf();
        }

        private static void BuildLineTable(
            IContainer container,
            string title,
            IReadOnlyList<PayslipLineDto> lines,
            string? totalLabel,
            decimal totalValue)
        {
            container.Border(1).BorderColor(Colors.Grey.Lighten2).Column(col =>
            {
                col.Item().Background(Colors.Grey.Lighten4).Padding(6).Text(title).SemiBold().FontSize(9.5f);
                col.Item().Padding(6).Table(table =>
                {
                    table.ColumnsDefinition(c =>
                    {
                        c.RelativeColumn(3);
                        c.RelativeColumn(1.5f);
                    });

                    if (lines.Count == 0)
                    {
                        table.Cell().ColumnSpan(2).PaddingVertical(4).Text("None").FontSize(8.5f).FontColor(Colors.Grey.Medium);
                    }
                    else
                    {
                        foreach (var l in lines)
                        {
                            var label = string.IsNullOrWhiteSpace(l.Meta) ? l.Name : $"{l.Name} ({l.Meta})";
                            table.Cell().PaddingVertical(2).Text(label).FontSize(9);
                            table.Cell().PaddingVertical(2).AlignRight().Text($"{l.Amount:N2}").FontSize(9);
                        }
                    }

                    if (totalLabel is not null)
                    {
                        table.Cell().PaddingTop(4).BorderTop(1).BorderColor(Colors.Grey.Lighten2).Text(totalLabel).SemiBold();
                        table.Cell().PaddingTop(4).BorderTop(1).BorderColor(Colors.Grey.Lighten2).AlignRight().Text($"{totalValue:N2}").SemiBold();
                    }
                });
            });
        }

        private static void AddSettlementRow(TableDescriptor table, string label, decimal amount)
        {
            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(6).Text(label);
            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(6).AlignRight().Text($"{amount:N2}");
        }
    }
}
