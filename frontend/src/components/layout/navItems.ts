import type { LucideIcon } from 'lucide-react';
import {
  Award,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  CreditCard,
  FileCheck,
  FileText,
  GitBranch,
  History,
  Landmark,
  Layers,
  LayoutDashboard,
  MapPin,
  Network,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';

export interface NavEntry {
  divider?: boolean;
  label: string;
  icon?: LucideIcon;
  to?: string;
  perm?: string;
  end?: boolean;
}

export const navItems: NavEntry[] = [
  // Main
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Admin Dashboard', icon: Shield, to: '/admin', perm: 'MasterData.Manage' },
  { label: 'Employees', icon: Users, to: '/employees', perm: 'Employees.View' },
  { label: 'Org Chart', icon: Network, to: '/org-chart', perm: 'Employees.View' },
  { label: 'Attendance', icon: Clock, to: '/attendance', perm: 'Attendance.View' },
  { label: 'Leaves', icon: Calendar, to: '/leaves' },

  // Finance
  { divider: true, label: 'Finance' },
  { label: 'Loans', icon: Landmark, to: '/loans', perm: 'Loans.View' },
  { label: 'Advances', icon: Wallet, to: '/advances' },
  { label: 'Payroll', icon: CreditCard, to: '/payroll', perm: 'Payroll.View', end: true },
  { label: 'Payroll Setup', icon: Sliders, to: '/payroll/setup', perm: 'PayrollSetup.Manage' },
  { label: 'Settlements', icon: FileCheck, to: '/settlements', perm: 'Settlement.Manage' },
  { label: 'ERP Finance Sync', icon: Network, to: '/erp-integration', perm: 'Payroll.View' },
  { label: 'My Payslips', icon: FileText, to: '/my/payslips', perm: 'Payslips.View' },

  // Organization
  { divider: true, label: 'Organization' },
  { label: 'Companies', icon: Building2, to: '/companies', perm: 'MasterData.Manage' },
  { label: 'Departments', icon: GitBranch, to: '/departments', perm: 'MasterData.Manage' },
  { label: 'Designations', icon: Award, to: '/designations', perm: 'MasterData.Manage' },
  { label: 'Grades', icon: BarChart3, to: '/grades', perm: 'MasterData.Manage' },
  { label: 'Locations', icon: MapPin, to: '/locations', perm: 'MasterData.Manage' },
  { label: 'Shifts', icon: Clock, to: '/shifts', perm: 'MasterData.Manage' },
  { label: 'Sections', icon: Layers, to: '/sections', perm: 'MasterData.Manage' },
  { label: 'Emp. Status', icon: UserCheck, to: '/employee-status', perm: 'MasterData.Manage' },

  // System
  { divider: true, label: 'System' },
  { label: 'Users', icon: UserCog, to: '/users', perm: 'Users.Manage' },
  { label: 'Roles', icon: Shield, to: '/roles', perm: 'Roles.Manage' },
  { label: 'Reports', icon: Briefcase, to: '/reports', perm: 'Reports.View' },
  { label: 'Audit Log', icon: History, to: '/audit-logs', perm: 'Audit.View' },
  { label: 'Settings', icon: Settings, to: '/settings', perm: 'Settings.Manage' },
];
