import { useAuthStore } from '@/store/authStore';

export function usePermission(code: string | undefined): boolean {
  const permissions = useAuthStore((s) => s.permissions);
  if (!code) return true;
  if (permissions.includes('*')) return true;
  return permissions.includes(code);
}
