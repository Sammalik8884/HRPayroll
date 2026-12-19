import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/types';

interface ProfileInfo {
  employeeId?: number | null;
  roles: string[];
  permissions: string[];
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  employeeId: number | null;
  roles: string[];
  permissions: string[];
  setUser: (user: AuthUser) => void;
  setProfile: (profile: ProfileInfo) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      employeeId: null,
      roles: [],
      permissions: [],
      setUser: (user) => {
        localStorage.setItem('accessToken', user.accessToken);
        localStorage.setItem('refreshToken', user.refreshToken);
        set({ user, isAuthenticated: true });
      },
      setProfile: (profile) =>
        set({
          employeeId: profile.employeeId ?? null,
          roles: profile.roles ?? [],
          permissions: profile.permissions ?? [],
        }),
      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, isAuthenticated: false, employeeId: null, roles: [], permissions: [] });
      },
    }),
    {
      name: 'hrm-auth',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        employeeId: state.employeeId,
        roles: state.roles,
        permissions: state.permissions,
      }),
    }
  )
);
