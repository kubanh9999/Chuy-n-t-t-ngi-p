import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore, type RoleName } from './store/authStore';
import  LandingPage from './pages/LandingPage';
import About from './pages/About';
import DashboardLayout from './components/DashboardLayout';

import { AdminDashboard, TeacherDashboard, StudentDashboard, ParentDashboard } from './pages/Dashboards';

function RoleGuard({ allowedRole, children }: { allowedRole: RoleName; children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) return <Navigate to={`/${user.role.toLowerCase()}`} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<About />} />
        <Route element={<DashboardLayout />}>
          <Route path="/admin" element={<RoleGuard allowedRole="ADMIN"><AdminDashboard /></RoleGuard>} />
          <Route path="/teacher" element={<RoleGuard allowedRole="TEACHER"><TeacherDashboard /></RoleGuard>} />
          <Route path="/student" element={<RoleGuard allowedRole="STUDENT"><StudentDashboard /></RoleGuard>} />
          <Route path="/parent" element={<RoleGuard allowedRole="PARENT"><ParentDashboard /></RoleGuard>} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}