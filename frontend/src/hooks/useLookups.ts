import { useQuery } from '@tanstack/react-query';
import { companyApi } from '@/services/companyApi';
import { departmentApi } from '@/services/departmentApi';
import { designationApi } from '@/services/designationApi';
import { gradeApi } from '@/services/gradeApi';
import { sectionApi } from '@/services/sectionApi';
import { shiftApi } from '@/services/shiftApi';
import { employeeStatusApi } from '@/services/employeeStatusApi';
import { leaveTypesApi } from '@/services/masterDataApi';

export function useLookups() {
  const staleTime = 1000 * 60 * 5;

  const companies = useQuery({
    queryKey: ['lookup', 'companies'],
    queryFn: () => companyApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const departments = useQuery({
    queryKey: ['lookup', 'departments'],
    queryFn: () => departmentApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const designations = useQuery({
    queryKey: ['lookup', 'designations'],
    queryFn: () => designationApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const grades = useQuery({
    queryKey: ['lookup', 'grades'],
    queryFn: () => gradeApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const shifts = useQuery({
    queryKey: ['lookup', 'shifts'],
    queryFn: () => shiftApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const sections = useQuery({
    queryKey: ['lookup', 'sections'],
    queryFn: () => sectionApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const statuses = useQuery({
    queryKey: ['lookup', 'statuses'],
    queryFn: () => employeeStatusApi.getAll().then((r) => r.data ?? []),
    staleTime,
  });

  const leaveTypes = useQuery({
    queryKey: ['lookup', 'leaveTypes'],
    queryFn: () => leaveTypesApi.getPaged({ page: 1, pageSize: 100 }).then((r) => r.data?.items ?? []),
    staleTime,
  });

  return {
    companies: companies.data ?? [],
    departments: departments.data ?? [],
    designations: designations.data ?? [],
    grades: grades.data ?? [],
    shifts: shifts.data ?? [],
    sections: sections.data ?? [],
    statuses: statuses.data ?? [],
    leaveTypes: leaveTypes.data ?? [],
    isLoading:
      companies.isLoading ||
      departments.isLoading ||
      designations.isLoading ||
      grades.isLoading ||
      shifts.isLoading ||
      sections.isLoading ||
      statuses.isLoading ||
      leaveTypes.isLoading,
  };
}
