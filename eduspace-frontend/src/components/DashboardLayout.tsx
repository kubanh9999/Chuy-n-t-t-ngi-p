import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut, LayoutDashboard, BookOpen, Bot, BarChart3, Users, FileText } from 'lucide-react';
import { useAuthStore, type RoleName } from '../store/authStore';

const MENU_BY_ROLE: Record<RoleName, { label: string; icon: typeof LayoutDashboard }[]> = {
  ADMIN: [
    { label: 'Tổng quan hệ thống', icon: LayoutDashboard },
    { label: 'Quản lý người dùng & RBAC', icon: Users },
    { label: 'Nhật ký hoạt động (Audit)', icon: FileText },
  ],
  TEACHER: [
    { label: 'Lớp học của tôi', icon: BookOpen },
    { label: 'Học liệu RAG & Sinh đề AI', icon: Bot },
    { label: 'Learning Analytics', icon: BarChart3 },
  ],
  STUDENT: [
    { label: 'Lớp học & Bài tập', icon: BookOpen },
    { label: 'Socratic AI Tutor 24/7', icon: Bot },
  ],
  PARENT: [
    { label: 'Tiến độ & Bảng điểm con', icon: BarChart3 },
    { label: 'Cảnh báo học lực sớm', icon: FileText },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return null;
  const menus = MENU_BY_ROLE[user.role];

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between p-4">
        <div>
          <div className="px-3 py-2 mb-6">
            <h2 className="text-xl font-bold text-blue-600">EduSpace</h2>
            <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {user.role}
            </span>
          </div>
          <nav className="space-y-1">
            {menus.map((item, idx) => (
              <button
                key={item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                  idx === 0 ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="px-3 mb-3">
            <div className="text-sm font-semibold text-slate-800">{user.full_name}</div>
            <div className="text-xs text-slate-500">{user.email}</div>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}