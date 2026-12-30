import { authenticate } from '../store/authStore';
import Header from '../pages/Header';
import Footer from '../pages/Footer';
import { useState } from "react";
import {
  BookOpen,
  ClipboardList,
  MessagesSquare,
  TrendingUp,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  GraduationCap,
  UserRound,
  Users,
} from "lucide-react";
import logoImg from '../components/image/remologo.webp';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await authenticate(username, password, remember);
      window.location.assign(new URLSearchParams(location.search).get("next")==="chat" ? "/dashboard/student?tab=chat" : "/dashboard");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi đăng nhập."
      );
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: MessagesSquare, title: "Hỏi đáp", desc: "với gia sư" },
    { icon: ClipboardList, title: "Quản lý", desc: "bài tập" },
    { icon: BookOpen, title: "Học liệu", desc: "theo lớp" },
    { icon: TrendingUp, title: "Theo dõi", desc: "tiến độ" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-100">

      {/* Header */}

  <Header />
      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-2 gap-12 items-center">

        {/* Left content */}
        <section className="hidden lg:block">

          <p className="text-blue-600 font-bold tracking-widest uppercase text-sm mb-4">
            Explore · Learn · Grow
          </p>

          <h1 className="text-6xl font-extrabold text-slate-900 leading-tight">
            Edu<span className="text-blue-600">Space</span>
          </h1>

          <h2 className="text-3xl font-bold text-slate-800 mt-5 leading-snug">
            Nền tảng giáo dục thông minh
            <br />
            cho tương lai bền vững
          </h2>

          <div className="w-36 h-1.5 bg-amber-400 rounded-full mt-6 mb-9" />

          <ul className="grid grid-cols-4 divide-x divide-slate-200 py-2">
            {features.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="text-center text-sm">
                <Icon aria-hidden="true" size={26} strokeWidth={1.7} className="mx-auto mb-3 text-blue-700" />
                <p className="font-semibold text-slate-800">{title}</p>
                <p className="text-slate-600">{desc}</p>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-start gap-4 border-t border-slate-200 pt-6">
            <Users aria-hidden="true" size={24} strokeWidth={1.7} className="mt-0.5 shrink-0 text-blue-700" />
            <div>
              <h3 className="font-semibold text-slate-900">Kết nối gia đình và nhà trường</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Giáo viên giao bài, học sinh nộp bài và phụ huynh theo dõi kết quả từng môn ngay trên EduSpace.
              </p>
            </div>
          </div>
        </section>

        {/* Login form */}
        <section className="w-full max-w-xl mx-auto">

          <div className="bg-white rounded-3xl shadow-xl shadow-blue-100/70 border border-sky-100 p-7 sm:p-10">

            <div className="text-center mb-8">
              <a href="/" aria-label="EduSpace – Về trang chủ"><img
                src={logoImg}
                alt="EduSpace"
                className="h-20 mx-auto object-contain mb-4"
              /></a>

              <h2 className="text-3xl font-extrabold text-slate-900">
                Đăng nhập EduSpace
              </h2>

              <p className="text-slate-500 mt-2">
                Bắt đầu hành trình học tập thông minh cùng chúng tôi!
              </p>
            </div>

            {/* Role information */}
            <div className="grid grid-cols-3 gap-2 mb-7">
              {[
                { label: "Admin", icon: ShieldCheck },
                { label: "Đào tạo", icon: GraduationCap },
                { label: "Tuyển sinh", icon: Users },
                { label: "Giáo viên", icon: GraduationCap },
                { label: "Học sinh", icon: UserRound },
                { label: "Phụ huynh", icon: Users },
              ].map((role) => {
                const Icon = role.icon;

                return (
                  <div
                    key={role.label}
                    className="rounded-xl bg-sky-50 text-slate-600 p-3 text-center"
                  >
                    <Icon className="mx-auto mb-1 text-blue-600" size={21} />
                    <span className="text-xs font-semibold">
                      {role.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleLogin} className="space-y-5">

              {/* Username */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email
                </label>

                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />

                  <input
                    type="email"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nhập email"
                    required
                    className="w-full pl-12 pr-4 py-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Mật khẩu
                </label>

                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    required
                    className="w-full pl-12 pr-12 py-4 rounded-xl border border-slate-200 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {/* Remember */}
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                  Ghi nhớ đăng nhập
                </label>

                <a href="/forgot-password" className="text-blue-600 font-semibold hover:underline">
                  Quên mật khẩu?
                </a>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-200 transition"
              >
                <LogIn size={20} />
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>

            </form>

            <div id="support" className="mt-7 pt-6 border-t border-slate-100">
              <div className="rounded-xl bg-sky-50 p-4">
                <p className="font-bold text-blue-800">
                  Cần hỗ trợ?
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  Liên hệ quản trị viên EduSpace nếu bạn gặp vấn đề khi đăng nhập.
                </p>
              </div>
            </div>

          </div>

          <p className="text-center text-sm text-slate-500 mt-6">

          </p>

        </section>
      </main>
        <Footer onOpenLogin={() => window.scrollTo(0,0)} />
    </div>
  );
}
