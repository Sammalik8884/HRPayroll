
namespace Application.DTOs.Section
{
    public class UpdateSectionDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public bool IsActive { get; set; } 
        public int DepartmentId { get; set; }
    }
}
