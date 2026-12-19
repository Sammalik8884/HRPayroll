using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;


namespace Infrastructure.Persistence.Configurations
{
    public class CompanyConfiguration : IEntityTypeConfiguration<Company>
    {
        public void Configure(EntityTypeBuilder<Company> builder)
        {
            builder.ToTable("Companies");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.Name).IsRequired().HasMaxLength(100);
            builder.Property(e => e.Address).HasMaxLength(200);
            builder.Property(e => e.Phone).HasMaxLength(20);
            builder.Property(e => e.Email).HasMaxLength(100);
            builder.Property(e => e.LogoPath).HasMaxLength(100);
            builder.Property(e=>e.IsActive).IsRequired();
            builder.Property(e => e.ExternalProduct).HasMaxLength(50);
            builder.Property(e => e.ExternalTenantId).HasMaxLength(64);
            builder.Property(e => e.Currency).IsRequired().HasMaxLength(8).HasDefaultValue("PKR");
            builder.HasIndex(e => new { e.ExternalProduct, e.ExternalTenantId }).IsUnique().HasFilter("[ExternalProduct] IS NOT NULL AND [ExternalTenantId] IS NOT NULL AND [IsDeleted] = 0");
            builder.HasQueryFilter(e => !e.IsDeleted);

        }
    }
}
