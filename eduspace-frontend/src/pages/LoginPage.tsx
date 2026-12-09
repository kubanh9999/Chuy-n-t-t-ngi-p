import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Lock, CheckCircle2 } from 'lucide-react';
import EduSpaceLogo from '../components/image/logo.webp';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 mb-5 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Quay về trang giới thiệu
        </Link>

        <div className="bg-white rounded-3xl shadow-xl shadow-sky-900/10 border border-sky-100 p-8">
          <div className="flex flex-col items-center text-center mb-7">
            <EduSpaceLogo />
            <h1 className="text-xl font-bold text-slate-900 mt-5">Đăng nhập tài khoản</h1>
            <p className="text-sm text-slate-500 mt-1">
              Chào mừng bạn quay trở lại hệ sinh thái EduSpace
            </p>
          </div>

          {submitted && (
            <div className="mb-5 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-800 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              <div>
                Đã nhận thông tin đăng nhập cho <strong>{email}</strong>. Bước tiếp theo sẽ kết nối API xác thực và phân quyền RBAC.
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nhapemail@eduspace.vn"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mật khẩu</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm border-b-4 border-blue-800 active:border-b-0 transition cursor-pointer mt-2"
            >
              Đăng nhập
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}