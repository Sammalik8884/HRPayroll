import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input, Select } from '@/components/ui';
import { useDebounce } from '@/hooks/useDebounce';
import { employeeApi } from '@/services/employeeApi';

interface EmployeePickerProps {
  value: number | null | undefined;
  onChange: (id: number | null) => void;
  placeholder?: string;
  excludeId?: number;
  allowClear?: boolean;
}

export function EmployeePicker({
  value,
  onChange,
  placeholder = 'Select employee…',
  excludeId,
  allowClear = true,
}: EmployeePickerProps) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);

  const q = useQuery({
    queryKey: ['employees-lookup', debounced],
    queryFn: () => employeeApi.lookup(debounced).then((r) => r.data ?? []),
    staleTime: 1000 * 60,
  });

  const items = (q.data ?? []).filter((e) => e.id !== excludeId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <Input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Type name or code to filter…"
        style={{ minHeight: 36, fontSize: 13 }}
      />
      <Select
        value={value ? String(value) : ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">{allowClear ? placeholder : 'Choose…'}</option>
        {items.map((e) => (
          <option key={e.id} value={e.id}>
            {e.employeeCode} · {e.fullName} ({e.departmentName})
          </option>
        ))}
      </Select>
    </div>
  );
}
