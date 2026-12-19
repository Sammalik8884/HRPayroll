namespace Application.DTOs.Department
{
    public class CreateDepartmentDto
    {
        public string Name { get; set; }=string.Empty;
        public int CompanyId { get; set; }
        public int? ParentId { get; set; }
    }
}
