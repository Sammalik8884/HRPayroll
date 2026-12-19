namespace Application.DTOs.Department
{
    public class DepartmentDto
    {
        public int Id { get; set; }
        public string Name { get; set; }=string.Empty;
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public int? ParentId { get; set; }
        public string? ParentName { get; set; } = string.Empty;
       
    }
}
