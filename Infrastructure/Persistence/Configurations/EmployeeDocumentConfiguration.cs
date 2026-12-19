using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class EmployeeDocumentConfiguration : IEntityTypeConfiguration<EmployeeDocument>
    {
        public void Configure(EntityTypeBuilder<EmployeeDocument> builder)
        {
            builder.ToTable("EmployeeDocuments");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.DocumentType).IsRequired().HasMaxLength(50);
            builder.Property(e => e.FileName).IsRequired().HasMaxLength(255);
            builder.Property(e => e.StoredPath).IsRequired().HasMaxLength(500);
            builder.Property(e => e.ContentType).IsRequired().HasMaxLength(100);
            builder.Property(e => e.ExpiryDate).HasColumnType("datetime2");
            builder.Property(e => e.Notes).HasMaxLength(500);
            builder.HasOne(e => e.Employee)
                .WithMany()
                .HasForeignKey(e => e.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
            builder.HasIndex(e => e.EmployeeId);
            builder.HasQueryFilter(e => !e.IsDeleted);
        }
    }
}
