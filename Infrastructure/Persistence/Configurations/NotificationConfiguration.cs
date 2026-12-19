using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class NotificationConfiguration : IEntityTypeConfiguration<Notification>
    {
        public void Configure(EntityTypeBuilder<Notification> builder)
        {
            builder.ToTable("Notifications");
            builder.HasKey(e => e.Id);
            builder.Property(e => e.Title).IsRequired().HasMaxLength(150);
            builder.Property(e => e.Message).IsRequired().HasMaxLength(1000);
            builder.Property(e => e.Type).IsRequired().HasMaxLength(30);
            builder.Property(e => e.Link).HasMaxLength(300);
            builder.Property(e => e.ReadAt).HasColumnType("datetime2");
            builder.HasIndex(e => new { e.UserId, e.IsRead });
        }
    }
}
