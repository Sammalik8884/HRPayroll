import api from '@/lib/api';
import type { LoginRequest, LoginResponse, ApiResponse, RegisterRequest } from '@/types';

export interface ForgotPasswordResponse {
  message: string;
  resetToken?: string | null;
  expiresAt?: string | null;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export const authService = {
  forgotPassword: (email: string) =>
    api.post<ApiResponse<ForgotPasswordResponse>>('/auth/forgot-password', { email }).then((r) => r.data),

  resetPassword: (data: ResetPasswordRequest) =>
    api.post<ApiResponse<null>>('/auth/reset-password', data).then((r) => r.data),

  login: (data: LoginRequest) =>
    api.post<ApiResponse<LoginResponse>>('/auth/login', data).then((r) => r.data),

  register: (data: RegisterRequest) =>
    api.post<ApiResponse<null>>('/auth/register', data).then((r) => r.data),

  logout: (refreshToken: string) =>
    api.post<ApiResponse<null>>('/auth/logout', JSON.stringify(refreshToken)).then((r) => r.data),

  me: () =>
    api.get<ApiResponse<{
      userId: number;
      fullName: string;
      email: string;
      employeeId?: number | null;
      roles: string[];
      permissions: string[];
    }>>('/auth/me').then((r) => r.data),

  refreshToken: (token: string) =>
    api.post<ApiResponse<LoginResponse>>('/auth/refresh', JSON.stringify(token)).then((r) => r.data),
};
