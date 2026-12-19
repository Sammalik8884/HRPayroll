using Domain.Common;

namespace Domain.Entities
{
    public class Company : AuditableEntity
    {
       
        public string Name { get; set; }=string.Empty;
        public string? Address { get; set; } 
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? LogoPath { get; set; }
        public bool IsActive { get; set; } = true;
        /// <summary>Product that owns this company when bound to a connected suite product (mytecherp, fieldzenpro). Null = standalone.</summary>
        public string? ExternalProduct { get; set; }
        /// <summary>Tenant id in the connected product (unique together with ExternalProduct).</summary>
        public string? ExternalTenantId { get; set; }
        public string Currency { get; set; } = "PKR";
        public virtual ICollection<Department> Departments { get; set; } = new List<Department>();

    }
}
