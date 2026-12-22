import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout, PublicLayout } from '@/layouts/PublicLayout';
import { FullPageLoader, GuestOnly, RequireRole } from './guards';

// Route-level code splitting.
const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const DesignsPage = lazy(() => import('@/pages/DesignsPage').then((m) => ({ default: m.DesignsPage })));
const auth = () => import('@/features/auth/AuthPages');
const LoginPage = lazy(() => auth().then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() => auth().then((m) => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() => auth().then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => auth().then((m) => ({ default: m.ResetPasswordPage })));
const OwnerDashboard = lazy(() => import('@/features/dashboard/OwnerDashboard').then((m) => ({ default: m.OwnerDashboard })));
const homes = () => import('@/features/dashboard/RoleHomes');
const StaffDashboard = lazy(() => homes().then((m) => ({ default: m.StaffDashboard })));
const StaffTasksPage = lazy(() => homes().then((m) => ({ default: m.StaffTasksPage })));
const CustomerHome = lazy(() => homes().then((m) => ({ default: m.CustomerHome })));
const customers = () => import('@/features/customers/CustomerPages');
const CustomerListPage = lazy(() => customers().then((m) => ({ default: m.CustomerListPage })));
const CustomerFormPage = lazy(() => customers().then((m) => ({ default: m.CustomerFormPage })));
const CustomerDetailPage = lazy(() => customers().then((m) => ({ default: m.CustomerDetailPage })));
const enquiries = () => import('@/features/enquiries/EnquiryPages');
const EnquiryListPage = lazy(() => enquiries().then((m) => ({ default: m.EnquiryListPage })));
const EnquiryCreatePage = lazy(() => enquiries().then((m) => ({ default: m.EnquiryCreatePage })));
const EnquiryDetailPage = lazy(() => enquiries().then((m) => ({ default: m.EnquiryDetailPage })));
const CustomerEnquiriesPage = lazy(() => enquiries().then((m) => ({ default: m.CustomerEnquiriesPage })));
const projects = () => import('@/features/projects/ProjectPages');
const ProjectListPage = lazy(() => projects().then((m) => ({ default: m.ProjectListPage })));
const ProjectFormPage = lazy(() => projects().then((m) => ({ default: m.ProjectFormPage })));
const ProjectDetailPage = lazy(() => import('@/features/projects/ProjectDetail').then((m) => ({ default: m.ProjectDetailPage })));
const settings = () => import('@/features/settings/SettingsPages');
const SettingsPage = lazy(() => settings().then((m) => ({ default: m.SettingsPage })));
const TeamPage = lazy(() => settings().then((m) => ({ default: m.TeamPage })));
const NotificationsPage = lazy(() => settings().then((m) => ({ default: m.NotificationsPage })));
const GalleryAdminPage = lazy(() => import('@/features/gallery/GalleryAdminPage').then((m) => ({ default: m.GalleryAdminPage })));
const InstallPage = lazy(() => import('@/pages/InstallPage').then((m) => ({ default: m.InstallPage })));
const SearchPage = lazy(() => import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage })));

const S = ({ children }: { children: ReactNode }) => <Suspense fallback={<FullPageLoader />}>{children}</Suspense>;

export function AppRouter() {
  return (
    <BrowserRouter>
      <S>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="designs" element={<DesignsPage />} />
            <Route path="install" element={<InstallPage />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="signup" element={<GuestOnly><SignupPage /></GuestOnly>} />
            <Route path="forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>

          <Route path="owner" element={<RequireRole roles={['OWNER']}><AppLayout /></RequireRole>}>
            <Route index element={<OwnerDashboard />} />
            <Route path="customers" element={<CustomerListPage />} />
            <Route path="customers/new" element={<CustomerFormPage />} />
            <Route path="customers/:id" element={<CustomerDetailPage />} />
            <Route path="customers/:id/edit" element={<CustomerFormPage />} />
            <Route path="enquiries" element={<EnquiryListPage base="/owner/enquiries" />} />
            <Route path="enquiries/new" element={<EnquiryCreatePage />} />
            <Route path="enquiries/:id" element={<EnquiryDetailPage base="/owner/enquiries" />} />
            <Route path="projects" element={<ProjectListPage />} />
            <Route path="projects/new" element={<ProjectFormPage />} />
            <Route path="projects/:id" element={<ProjectDetailPage mode="owner" />} />
            <Route path="projects/:id/edit" element={<ProjectFormPage />} />
            <Route path="team" element={<TeamPage />} />
            <Route path="gallery" element={<GalleryAdminPage />} />
          </Route>

          <Route path="staff" element={<RequireRole roles={['STAFF']}><AppLayout /></RequireRole>}>
            <Route index element={<StaffDashboard />} />
            <Route path="tasks" element={<StaffTasksPage />} />
            <Route path="projects/:id" element={<ProjectDetailPage mode="staff" />} />
            <Route path="enquiries" element={<EnquiryListPage base="/staff/enquiries" />} />
            <Route path="enquiries/:id" element={<EnquiryDetailPage base="/staff/enquiries" />} />
          </Route>

          <Route path="customer" element={<RequireRole roles={['CUSTOMER']}><AppLayout /></RequireRole>}>
            <Route index element={<CustomerHome />} />
            <Route path="enquiries" element={<CustomerEnquiriesPage />} />
            <Route path="projects/:id" element={<ProjectDetailPage mode="customer" />} />
          </Route>

          <Route element={<RequireRole roles={['OWNER', 'STAFF', 'CUSTOMER']}><AppLayout /></RequireRole>}>
            <Route path="settings" element={<SettingsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>
          <Route element={<RequireRole roles={['OWNER', 'STAFF']}><AppLayout /></RequireRole>}>
            <Route path="search" element={<SearchPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </S>
    </BrowserRouter>
  );
}
