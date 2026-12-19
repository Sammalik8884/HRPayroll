using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class HierarchyPrivilegeConfiguration : IEntityTypeConfiguration<HierarchyPrivilege>
    {
        public void Configure(EntityTypeBuilder<HierarchyPrivilege> builder)
        {
            builder.ToTable("HierarchyPrivileges");
            builder.HasKey(e => e.Id);
            builder.HasOne(e => e.Employee)
                .WithMany()
                .HasForeignKey(e => e.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasIndex(e => e.EmployeeId).IsUnique();
        }
    }
}
