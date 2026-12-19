using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class GradeAdvanceConfiguration : IEntityTypeConfiguration<GradeAdvance>
    {
        public void Configure(EntityTypeBuilder<GradeAdvance> builder)
        {
            builder.ToTable("GradeAdvances");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.MaxAmount).HasPrecision(18, 4);
            builder.Property(e => e.MaxPercentOfBasic).HasPrecision(18, 4);
            builder.HasOne(e => e.Grade)
                .WithMany()
                .HasForeignKey(e => e.GradeId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasIndex(e => e.GradeId).IsUnique().HasFilter("[IsDeleted] = 0");
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}
