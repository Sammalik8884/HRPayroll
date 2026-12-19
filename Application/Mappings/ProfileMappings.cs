using Application.DTOs.Company;
using AutoMapper;
using Domain.Entities;

namespace Application.Mappings
{
    public class ProfileMappings : Profile
    {
        public ProfileMappings()
        {
            CreateMap<Company, CompanyDto>();
            CreateMap <CreateCompanyDto, Company>();
            CreateMap<UpdateCompanyDto, Company>();
        }

    }
}
