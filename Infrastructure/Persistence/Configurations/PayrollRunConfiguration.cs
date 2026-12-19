using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;


namespace Infrastructure.Persistence.Configurations
{
    public class PayrollRunConfiguration : IEntityTypeConfiguration<PayrollRun>
    {
        public void Configure(EntityTypeBuilder<PayrollRun> builder)
        {
            builder.ToTable("PayRollRuns");
            builder.HasKey(x => x.Id);
            builder.HasQueryFilter(e => !e.IsDeleted);
            builder.Property(e => e.Status).HasConversion<string>().HasMaxLength(20);
            builder.Property(e => e.RunByUserId).HasMaxLength(1000);
            builder.Property(e => e.Notes).HasMaxLength(10000);
            builder.HasMany(e => e.PayrollRunDetails).WithOne(e => e.PayrollRun).HasForeignKey(e => e.PayrollRunId).OnDelete(DeleteBehavior.Restrict);
            builder.Property(e => e.RunDate).HasColumnType("datetime2");
            builder.Property(e => e.TotalGross).HasPrecision(18, 4);
            builder.Property(e => e.TotalNet).HasPrecision(18, 4);
            builder.Property(e => e.FinalizedAt).HasColumnType("datetime2");
            builder.Property(e => e.FinalizedBy).HasMaxLength(100);
            builder.Property(e => e.ErpSyncStatus).HasMaxLength(30);
            builder.Property(e => e.ErpVoucherNumber).HasMaxLength(60);
            builder.Property(e => e.ErpDisbursementRef).HasMaxLength(60);
            builder.Property(e => e.ErpPaymentReference).HasMaxLength(200);
            builder.HasOne(e => e.Company).WithMany().HasForeignKey(e => e.CompanyId).OnDelete(DeleteBehavior.Restrict);
            builder.HasIndex(e => new { e.CompanyId, e.Year, e.Month }).IsUnique().HasFilter("[IsDeleted] = 0");



        }
    }
}
