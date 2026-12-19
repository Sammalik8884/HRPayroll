namespace Application.DTOs.Department
{
    public class UpdateDepartmentDto
    {
        public string Name { get; set; } = string.Empty;
        public int CompanyId { get; set; }
        public int? ParentId { get; set; }
        
    }
}
