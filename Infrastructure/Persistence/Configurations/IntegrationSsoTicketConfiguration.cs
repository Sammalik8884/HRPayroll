using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class IntegrationSsoTicketConfiguration : IEntityTypeConfiguration<IntegrationSsoTicket>
    {
        public void Configure(EntityTypeBuilder<IntegrationSsoTicket> builder)
        {
            builder.ToTable("IntegrationSsoTickets");
            builder.HasKey(x => x.Id);
            builder.Property(x => x.TicketHash).IsRequired().HasMaxLength(64);
            builder.HasIndex(x => x.TicketHash).IsUnique();
            builder.HasIndex(x => x.ExpiresAt);
        }
    }
}
