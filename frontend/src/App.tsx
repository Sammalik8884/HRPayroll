import { Suspense, lazy, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProtectedRoute, PublicRoute } from '@/components/auth/RouteGuards';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { EmployeesPage } from '@/pages/employees/EmployeesPage';
import { CompaniesPage } from '@/pages/companies/CompaniesPage';
import { DesignationsPage } from '@/pages/designations/DesignationsPage';
import { GradesPage } from '@/pages/grades/GradesPage';
import { DepartmentsPage } from '@/pages/departments/DepartmentsPage';
import { EmployeeStatusPage } from '@/pages/employee-status/EmployeeStatusPage';
import { SectionsPage } from '@/pages/sections/SectionsPage';
import { ShiftsPage } from '@/pages/shifts/ShiftsPage';
import { Spinner } from '@/components/ui';
import { MarketingLayout } from '@/components/marketing/MarketingLayout';
import LandingHomePage from '@/pages/landing/LandingHomePage';

const FeaturesLandingPage = lazy(() => import('@/pages/landing/FeaturesLandingPage'));
const SolutionsLandingPage = lazy(() => import('@/pages/landing/SolutionsLandingPage'));
const PricingLandingPage = lazy(() => import('@/pages/landing/PricingLandingPage'));
const RoiCalculatorLandingPage = lazy(() => import('@/pages/landing/RoiCalculatorLandingPage'));
const SecurityLandingPage = lazy(() => import('@/pages/landing/SecurityLandingPage'));
const AboutLandingPage = lazy(() => import('@/pages/landing/AboutLandingPage'));
const PrivacyLandingPage = lazy(() => import('@/pages/landing/LegalLandingPages').then((m) => ({ default: m.PrivacyLandingPage })));
const TermsLandingPage = lazy(() => import('@/pages/landing/LegalLandingPages').then((m) => ({ default: m.TermsLandingPage })));

const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'));
const AuditLogsPage = lazy(() => import('@/pages/audit/AuditLogsPage'));
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));
const UsersPage = lazy(() => import('@/pages/users/UsersPage'));
const RolesPage = lazy(() => import('@/pages/roles/RolesPage'));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'));
const LocationsPage = lazy(() => import('@/pages/locations/LocationsPage'));
const EmployeeFormPage = lazy(() => import('@/pages/employees/EmployeeFormPage'));
const EmployeeProfilePage = lazy(() => import('@/pages/employees/EmployeeProfilePage'));
const OrgChartPage = lazy(() => import('@/pages/hierarchy/OrgChartPage'));
const AttendancePage = lazy(() => import('@/pages/attendance/AttendancePage'));
const AttendanceSetupPage = lazy(() => import('@/pages/attendance/AttendanceSetupPage'));
const LeavesPage = lazy(() => import('@/pages/leaves/LeavesPage'));
const LoansPage = lazy(() => import('@/pages/loans/LoansPage'));
const AdvancesPage = lazy(() => import('@/pages/advances/AdvancesPage'));
const PayrollPage = lazy(() => import('@/pages/payroll/PayrollPage'));
const PayrollRunDetailPage = lazy(() => import('@/pages/payroll/PayrollRunDetailPage'));
const PayrollSetupPage = lazy(() => import('@/pages/payroll/PayrollSetupPage'));
const MyPayslipsPage = lazy(() => import('@/pages/payroll/MyPayslipsPage'));
const SettlementsPage = lazy(() => import('@/pages/settlements/SettlementsPage'));
const ErpIntegrationPage = lazy(() => import('@/pages/integrations/ErpIntegrationPage'));
const SsoCallbackPage = lazy(() => import('@/pages/auth/SsoCallbackPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5,
    },
  },
});

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><Spinner size={24} /></div>}>
      {children}
    </Suspense>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public marketing landing pages (accessible signed out or signed in) */}
          <Route element={<MarketingLayout />}>
            <Route path="/" element={<LandingHomePage />} />
            <Route path="/features" element={<LazyPage><FeaturesLandingPage /></LazyPage>} />
            <Route path="/solutions" element={<LazyPage><SolutionsLandingPage /></LazyPage>} />
            <Route path="/pricing" element={<LazyPage><PricingLandingPage /></LazyPage>} />
            <Route path="/roi-calculator" element={<LazyPage><RoiCalculatorLandingPage /></LazyPage>} />
            <Route path="/security" element={<LazyPage><SecurityLandingPage /></LazyPage>} />
            <Route path="/about" element={<LazyPage><AboutLandingPage /></LazyPage>} />
            <Route path="/privacy" element={<LazyPage><PrivacyLandingPage /></LazyPage>} />
            <Route path="/terms" element={<LazyPage><TermsLandingPage /></LazyPage>} />
          </Route>

          {/* One-time-ticket sign-in from a connected product (works whether or not someone is already signed in) */}
          <Route path="/sso-callback" element={<LazyPage><SsoCallbackPage /></LazyPage>} />

          {/* Public routes */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>

          {/* Protected app routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<LazyPage><DashboardPage /></LazyPage>} />
              <Route path="/admin" element={<LazyPage><AdminDashboardPage /></LazyPage>} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/employees/new" element={<LazyPage><EmployeeFormPage /></LazyPage>} />
              <Route path="/employees/:id" element={<LazyPage><EmployeeProfilePage /></LazyPage>} />
              <Route path="/employees/:id/edit" element={<LazyPage><EmployeeFormPage /></LazyPage>} />
              <Route path="/org-chart" element={<LazyPage><OrgChartPage /></LazyPage>} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/attendance" element={<LazyPage><AttendancePage /></LazyPage>} />
              <Route path="/attendance/setup" element={<LazyPage><AttendanceSetupPage /></LazyPage>} />
              <Route path="/leaves" element={<LazyPage><LeavesPage /></LazyPage>} />
              <Route path="/loans" element={<LazyPage><LoansPage /></LazyPage>} />
              <Route path="/advances" element={<LazyPage><AdvancesPage /></LazyPage>} />
              <Route path="/payroll" element={<LazyPage><PayrollPage /></LazyPage>} />
              <Route path="/payroll/runs/:id" element={<LazyPage><PayrollRunDetailPage /></LazyPage>} />
              <Route path="/payroll/setup" element={<LazyPage><PayrollSetupPage /></LazyPage>} />
              <Route path="/payroll/new" element={<Navigate to="/payroll" replace />} />
              <Route path="/settlements" element={<LazyPage><SettlementsPage /></LazyPage>} />
              <Route path="/erp-integration" element={<LazyPage><ErpIntegrationPage /></LazyPage>} />
              <Route path="/my/payslips" element={<LazyPage><MyPayslipsPage /></LazyPage>} />
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/designations" element={<DesignationsPage />} />
              <Route path="/grades" element={<GradesPage />} />
              <Route path="/locations" element={<LazyPage><LocationsPage /></LazyPage>} />
              <Route path="/shifts" element={<ShiftsPage />} />
              <Route path="/sections" element={<SectionsPage />} />
              <Route path="/employee-status" element={<EmployeeStatusPage />} />
              <Route path="/users" element={<LazyPage><UsersPage /></LazyPage>} />
              <Route path="/roles" element={<LazyPage><RolesPage /></LazyPage>} />
              <Route path="/reports" element={<LazyPage><ReportsPage /></LazyPage>} />
              <Route path="/audit-logs" element={<LazyPage><AuditLogsPage /></LazyPage>} />
              <Route path="/notifications" element={<LazyPage><NotificationsPage /></LazyPage>} />
              <Route path="/settings" element={<LazyPage><SettingsPage /></LazyPage>} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
