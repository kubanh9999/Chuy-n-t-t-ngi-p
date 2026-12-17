import { Award } from 'lucide-react';
import logoImg from '../components/image/remologo.webp';
import type { RoleKey } from './Header';

interface FooterProps {
  onOpenLogin: (role?: RoleKey) => void;
}

const QUICK_ROLES: { key: RoleKey; label: string; highlight?: boolean }[] = [
  { key: 'admin', label: 'Quản trị viên (Admin)' },
  { key: 'teacher', label: 'Giảng viên (Teacher)' },
  { key: 'student', label: 'Học viên (Student)', highlight: true },
  { key: 'parent', label: 'Phụ huynh (Parent)' },
];

export default function Footer({ onOpenLogin }: FooterProps) {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-10 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          {/* Cột thương hiệu */}
          <div className="md:col-span-5 space-y-4">
            <a href="#" className="inline-flex items-center gap-3">
              <div className="bg-white px-auto py-2 rounded-xl">
                <img
                  src={logoImg}
                  alt="EduSpace - Explore Learn Grow"
                  className="h-10 w-auto object-contain"
                />
              </div>
            </a>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Hệ sinh thái Lớp học Thông minh Tổng hợp tích hợp Trợ lý AI Socratic (RAG) và Phân quyền Quản lý Toàn diện.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 border border-slate-700 text-xs text-sky-300 font-medium">
              <Award className="w-4 h-4 text-sky-400 shrink-0" />
              {/* <span>Đồ án Tốt nghiệp — CITD • Trường Đại học Công nghệ Thông tin (UIT - ĐHQG TP.HCM)</span> */}
            </div>
          </div>

          {/* Cột Liên kết nhanh */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wider">Khám phá</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <a href="#tong-quan" className="hover:text-sky-400 transition-colors">
                  Tổng quan nền tảng
                </a>
              </li>
              <li>
                <a href="#trai-nghiem-ai" className="hover:text-sky-400 transition-colors">
                  Trải nghiệm AI Socratic
                </a>
              </li>
              <li>
                <a href="#tinh-nang-ai" className="hover:text-sky-400 transition-colors">
                  4 Tính năng cốt lõi
                </a>
              </li>
              <li>
                <a href="#phan-quyen" className="hover:text-sky-400 transition-colors">
                  Hệ thống phân quyền 4 vai trò
                </a>
              </li>
            </ul>
          </div>

          {/* Cột Truy cập nhanh theo vai trò */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wider">
              Cổng truy cập Demo
            </h4>
            <p className="text-sm text-slate-400">Chọn nhanh phân hệ dành cho đối tượng của bạn:</p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {QUICK_ROLES.map((item) => (
                <button
                  key={item.key}
                  onClick={() => onOpenLogin(item.key)}
                  className={`text-left px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition-colors cursor-pointer ${
                    item.highlight ? 'text-sky-300' : 'text-slate-200'
                  }`}
                >
                  - {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bản quyền dưới cùng */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 EduSpace</p>
          <p className="text-slate-400 font-medium tracking-wide">EXPLORE • LEARN • GROW</p>
        </div>
      </div>
    </footer>
  );
}