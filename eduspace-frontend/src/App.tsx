import Office from "./pages/Office";
import AdmissionsPublic from './pages/AdmissionsPublic';
import Reset from './pages/Reset';

import { BrowserRouter, Routes, Route, Navigate, Outlet, useOutletContext } from 'react-router-dom';
import { useAuthStore, type RoleName } from './store/authStore';

import LandingPage from './pages/LandingPage';
import About from './pages/About';
import Login from './pages/Login';

import DashboardLayout from './components/DashboardLayout';

import AdminDashboard from './pages/Admin/AdminDashboard';
import TeacherDashboard from './pages/Teacher/TeacherDashboard';
import StudentDashboard from './pages/Student/StudentDashboard';
import ParentDashboard from './pages/Parent/ParentDashboard';

// Kiểm tra quyền truy cập
function RoleGuard({
  allowedRoles,
}: {
  allowedRoles: RoleName[];
}) {
  const user = useAuthStore((state) => state.user);
  const dashboard = useOutletContext();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={`/dashboard/${user.role.toLowerCase()}`}
        replace
      />
    );
  }

  return <Outlet context={dashboard} />;
}

// Chuyển người dùng đến Dashboard theo Role
function DashboardRedirect() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={`/dashboard/${user.role.toLowerCase()}`}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Trang công khai */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<About />} />
        <Route path="/forgot-password" element={<Reset />} />
        <Route path="/login" element={<Login />} />
        <Route path="/tuyen-sinh" element={<AdmissionsPublic />} />
        <Route path="/tra-cuu-ho-so" element={<AdmissionsPublic />} />

        {/* Dashboard */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardRedirect />} />

          {/* Admin */}
          <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
            <Route path="admin" element={<AdminDashboard />} />
          </Route>

          <Route element={<RoleGuard allowedRoles={['TRAINING']} />}><Route path="training" element={<Office />} /></Route>
          <Route element={<RoleGuard allowedRoles={['ADMISSIONS']} />}><Route path="admissions" element={<Office admissions />} /></Route>
          <Route element={<RoleGuard allowedRoles={['TEACHER']} />}>
            <Route path="teacher" element={<TeacherDashboard />} />
          </Route>

          {/* Student */}
          <Route element={<RoleGuard allowedRoles={['STUDENT']} />}>
            <Route path="student" element={<StudentDashboard />} />
          </Route>

          {/* Parent */}
          <Route element={<RoleGuard allowedRoles={['PARENT']} />}>
            <Route path="parent" element={<ParentDashboard />} />
          </Route>
        </Route>

        {/* Trang không tồn tại */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
