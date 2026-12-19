using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class AdvanceRuleConfiguration : IEntityTypeConfiguration<AdvanceRule>
    {
        public void Configure(EntityTypeBuilder<AdvanceRule> builder)
        {
            builder.ToTable("AdvanceRules");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.IsActive).HasDefaultValue(true);
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}
