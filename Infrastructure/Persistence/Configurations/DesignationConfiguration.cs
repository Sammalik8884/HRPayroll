using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Infrastructure.Persistence.Configurations
{
    public class DesignationConfiguration : IEntityTypeConfiguration<Designation>
    {
        public void Configure(EntityTypeBuilder<Designation> builder)
        {
            builder.ToTable("Designations");
            builder.HasKey(x => x.Id);
            builder.Property(x => x.Name).IsRequired().HasMaxLength(100);
            builder.HasIndex(x => new { x.CompanyId, x.Name }).IsUnique().HasFilter("[IsDeleted] = 0");
            builder.Property(x => x.Description).HasMaxLength(500);
            builder.HasQueryFilter(d => !d.IsDeleted);
            builder.Property(d => d.IsActive).HasDefaultValue(true);

        }
    }
}
