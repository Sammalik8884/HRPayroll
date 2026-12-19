using Domain.Entities;
using Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;


namespace Infrastructure.Persistence.Configurations
{
    public class AdvanceConfiguration : IEntityTypeConfiguration<Advance>
    {
        public void Configure(EntityTypeBuilder<Advance> builder)
        {
            builder.ToTable("Advances");
            builder.HasKey(e => e.Id);
            builder.HasOne(e=>e.Employee).WithMany(e=>e.Advances).HasForeignKey(e => e.EmployeeId).OnDelete(DeleteBehavior.Restrict);
            builder.Property(e => e.Amount).HasPrecision(18, 4);
            builder.Property(e => e.RequestDate).HasColumnType("datetime2");
            builder.Property(e => e.Status)
       .HasConversion<string>()
       .HasMaxLength(20)
       .HasDefaultValue(AdvanceStatus.Pending);
            builder.Property(e => e.RecoveryMonth).HasColumnType("datetime2");
            builder.Property(e => e.IsRecovered).HasDefaultValue(false);
            builder.Property(e => e.Reason).HasMaxLength(300);
            builder.Property(e => e.RejectionReason).HasMaxLength(300);
            builder.Property(e => e.ErpSyncStatus).HasMaxLength(30);
            builder.Property(e => e.ErpVoucherNumber).HasMaxLength(60);
            builder.Property(e => e.ErpDisbursementRef).HasMaxLength(60);
            builder.Property(e => e.ErpPaymentReference).HasMaxLength(200);
            builder.HasQueryFilter(e => !e.IsDeleted);



        }
    }
}
