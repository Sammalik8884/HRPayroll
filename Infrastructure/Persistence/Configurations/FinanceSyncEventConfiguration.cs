using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class FinanceSyncEventConfiguration : IEntityTypeConfiguration<FinanceSyncEvent>
    {
        public void Configure(EntityTypeBuilder<FinanceSyncEvent> builder)
        {
            builder.ToTable("FinanceSyncEvents");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.IdempotencyKey).IsRequired().HasMaxLength(160);
            builder.Property(e => e.EventType).IsRequired().HasMaxLength(40);
            builder.Property(e => e.SourceEntityType).IsRequired().HasMaxLength(40);
            builder.Property(e => e.ReferenceCode).HasMaxLength(60);
            builder.Property(e => e.Currency).HasMaxLength(8);
            builder.Property(e => e.GrossAmount).HasPrecision(18, 2);
            builder.Property(e => e.NetDisbursementAmount).HasPrecision(18, 2);
            builder.Property(e => e.StatutoryLiabilitiesAmount).HasPrecision(18, 2);
            builder.Property(e => e.RecoveriesAmount).HasPrecision(18, 2);
            builder.Property(e => e.PayloadJson).IsRequired();
            builder.Property(e => e.SyncStatus).IsRequired().HasMaxLength(30);
            builder.Property(e => e.ExternalVoucherNumber).HasMaxLength(60);
            builder.Property(e => e.ExternalDisbursementRef).HasMaxLength(60);
            builder.Property(e => e.ExternalPaymentStatus).HasMaxLength(40);
            builder.Property(e => e.ExternalChequeOrBankRef).HasMaxLength(200);
            builder.Property(e => e.LastError).HasMaxLength(1000);
            builder.HasIndex(e => e.IdempotencyKey).IsUnique();
            builder.HasIndex(e => new { e.CompanyId, e.SyncStatus });
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}