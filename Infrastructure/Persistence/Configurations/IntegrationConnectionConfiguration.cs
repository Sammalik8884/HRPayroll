using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class IntegrationConnectionConfiguration : IEntityTypeConfiguration<IntegrationConnection>
    {
        public void Configure(EntityTypeBuilder<IntegrationConnection> builder)
        {
            builder.ToTable("IntegrationConnections");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.TargetProduct).IsRequired().HasMaxLength(50);
            builder.Property(e => e.ExternalTenantId).IsRequired().HasMaxLength(64);
            builder.Property(e => e.ExternalCompanyName).HasMaxLength(200);
            builder.Property(e => e.BaseApiUrl).HasMaxLength(300);
            builder.Property(e => e.WebhookEndpointPath).HasMaxLength(200);
            builder.Property(e => e.ReturnPortalUrl).HasMaxLength(300);
            builder.Property(e => e.SharedSecret).IsRequired().HasMaxLength(128);
            builder.Property(e => e.LastSyncStatus).HasMaxLength(60);
            builder.Property(e => e.LastSyncError).HasMaxLength(1000);
            builder.HasOne(e => e.Company).WithMany().HasForeignKey(e => e.CompanyId).OnDelete(DeleteBehavior.Restrict);
            builder.HasIndex(e => new { e.TargetProduct, e.ExternalTenantId }).IsUnique().HasFilter("[IsDeleted] = 0");
            builder.HasIndex(e => e.CompanyId);
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}