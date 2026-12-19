using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class EmployeeReferenceConfiguration : IEntityTypeConfiguration<EmployeeReference>
    {
        public void Configure(EntityTypeBuilder<EmployeeReference> builder)
        {
            builder.ToTable("EmployeeReferences");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.Name).IsRequired().HasMaxLength(100);
            builder.Property(e => e.Relationship).IsRequired().HasMaxLength(50);
            builder.Property(e => e.Organization).HasMaxLength(150);
            builder.Property(e => e.Designation).HasMaxLength(100);
            builder.Property(e => e.Phone).HasMaxLength(20);
            builder.Property(e => e.Email).HasMaxLength(100);
            builder.Property(e => e.Notes).HasMaxLength(500);
            builder.HasOne(e => e.Employee)
                .WithMany()
                .HasForeignKey(e => e.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}
