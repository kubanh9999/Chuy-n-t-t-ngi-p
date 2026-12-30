import { useAuthStore } from "../store/authStore";
import logoImg from "../components/image/remologo.webp";

import { Link } from "react-router-dom";
export type RoleKey = "admin" | "teacher" | "student" | "parent";

export default function Header() {
  const user = useAuthStore(s=>s.user);
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-sky-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center">
          <img
            src={logoImg}
            alt="EduSpace - Explore Learn Grow"
            className="h-24 max-w-36 object-contain"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
          {/* Đổi thẻ <a> thành <Link to="/about"> */}
          <Link to="/about" className="hover:text-sky-600 transition">
            Giới thiệu
          </Link>
          <a href="/#tinh-nang" className="hover:text-sky-600 transition">
            Tính năng AI
          </a>
          <a href="/#he-sinh-thai" className="hover:text-sky-600 transition">
            Hệ sinh thái
          </a>
          <Link to="/tuyen-sinh" className="hover:text-sky-600 transition">
            Tuyển sinh
          </Link>
        </nav>

        {/* Khu vực nút Đăng nhập phía bên trên */}
        <div className="flex items-center gap-3">
          <Link
            to={user ? "/dashboard" : "/login"}
            className="px-5 py-2.5 rounded-xl font-bold text-sm text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 transition"
          >
            {user ? "Vào hệ thống" : "Đăng nhập"}
          </Link>
          <Link
            to={user?.role==="STUDENT" ? "/dashboard/student?tab=chat" : "/tuyen-sinh"}
            className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-sky-600 hover:bg-sky-500 border-b-4 border-blue-800 active:border-b-0 active:translate-y-0.5 transition"
          >
            {user?.role==="STUDENT" ? "Chat với AI" : "Nộp hồ sơ tuyển sinh"}
          </Link>
        </div>
      </div>
    </header>
  );
}
