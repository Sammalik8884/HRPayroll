using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;


namespace Infrastructure.Persistence.Configurations
{
    public class SettlementConfiguration : IEntityTypeConfiguration<Settlement>
    {
       public void Configure(EntityTypeBuilder<Settlement> builder)
        {
            builder.ToTable("Settlements");
            builder.HasKey(x => x.Id);
            builder.Property(e => e.ErpSyncStatus).HasMaxLength(30);
            builder.Property(e => e.ErpVoucherNumber).HasMaxLength(60);
            builder.Property(e => e.ErpDisbursementRef).HasMaxLength(60);
            builder.Property(e => e.ErpPaymentReference).HasMaxLength(200);
            builder.HasQueryFilter(e => !e.IsDeleted);
            builder.HasOne(e=>e.Employee).WithMany().HasForeignKey(e=>e.EmployeeId).OnDelete(DeleteBehavior.Restrict);
            builder.Property(e => e.SettlementDate).HasColumnType("datetime2");
            builder.Property(e => e.LastWorkingDate).HasColumnType("datetime2");
            builder.Property(e => e.SeparationType).HasMaxLength(20);
            builder.Property(e => e.Notes).HasMaxLength(1000);
            builder.Property(e => e.GraduityAmount).HasPrecision(18, 4);
            builder.Property(e => e.LeaveEncashmentAmount).HasPrecision(18, 4);
            builder.Property(e => e.PendingSalary).HasPrecision(18, 4);
            builder.Property(e => e.OutstandingLoan).HasPrecision(18, 4);
            builder.Property(e => e.AdvanceRecovery).HasPrecision(18, 4);
            builder.Property(e => e.OtherDeductions).HasPrecision(18, 4);
            builder.Property(e => e.YearsOfService).HasPrecision(18, 4);
            builder.Property(e => e.NetSettlement).HasPrecision(18, 4);

        }
    }
}
