using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;


namespace Infrastructure.Persistence.Configurations
{
    public class EmployeeConfiguration : IEntityTypeConfiguration<Employee>
    {
        public void Configure(EntityTypeBuilder<Employee> builder) 
        { 
          builder.ToTable("Employees");
           builder.HasKey(x => x.Id);
            builder.Property(x => x.FirstName).IsRequired().HasMaxLength(100);
            builder.Property(x => x.LastName).IsRequired().HasMaxLength(100);
            builder.Property(x => x.CNIC).IsRequired().HasMaxLength(13).IsFixedLength();
            builder.Property(x => x.ExternalEmployeeKey).HasMaxLength(64);
            builder.HasOne(x => x.Company).WithMany().HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
            builder.HasIndex(x => new { x.CompanyId, x.CNIC }).IsUnique().HasFilter("[IsDeleted] = 0");
            builder.HasIndex(x => new { x.CompanyId, x.ExternalEmployeeKey }).HasFilter("[ExternalEmployeeKey] IS NOT NULL");
            builder.Property(x => x.EmployeeCode).IsRequired().HasMaxLength(30);
            builder.HasIndex(x => new { x.CompanyId, x.EmployeeCode }).IsUnique().HasFilter("[EmployeeCode] <> '' AND [IsDeleted] = 0");
            builder.HasIndex(x => new { x.DepartmentId, x.EmployeeStatusId });
            builder.Property(x => x.MaritalStatus).HasMaxLength(20);
            builder.Property(x => x.EmergencyContactName).HasMaxLength(100);
            builder.Property(x => x.EmergencyContactPhone).HasMaxLength(20);
            builder.Property(e => e.BasicSalary).HasPrecision(18, 4);
            builder.Property(e => e.Gender).HasConversion<string>().HasMaxLength(10);
            builder.HasOne(e => e.ReportingManager).WithMany(e => e.Subordinates).HasForeignKey(e => e.ReportingManagerId).OnDelete(DeleteBehavior.Restrict);
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}
