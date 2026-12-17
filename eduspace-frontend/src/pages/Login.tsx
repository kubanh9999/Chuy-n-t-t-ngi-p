import Header from '../pages/Header';
import Footer from '../pages/Footer';
import { useState } from "react";
import {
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
      const response = await fetch(
        "http://127.0.0.1:8000/api/token/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Tên đăng nhập hoặc mật khẩu không đúng."
        );
      }

      if (remember) {
        localStorage.setItem("access", data.access);
        localStorage.setItem("refresh", data.refresh);
      } else {
        sessionStorage.setItem("access", data.access);
        sessionStorage.setItem("refresh", data.refresh);
      }

      // Sau khi đăng nhập thành công:
      // Cần gọi API lấy thông tin user và role
      window.location.href = "/dashboard";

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
    { icon: "🤖", title: "Trợ lý AI", desc: "học tập" },
    { icon: "📊", title: "Quản lý", desc: "hiệu quả" },
    { icon: "🎓", title: "Học tập", desc: "linh hoạt" },
    { icon: "🚀", title: "Phát triển", desc: "toàn diện" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-100">

      {/* Header */}
      {/* <header className="h-20 bg-white/90 backdrop-blur border-b border-sky-100">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">

          <a href="/" className="flex items-center">
            <img
              src={logoImg}
              alt="EduSpace"
              className="h-14 w-auto object-contain"
            />
          </a>

          <nav className="hidden md:flex gap-9 text-sm font-semibold text-slate-600">
            <a href="/about" className="hover:text-sky-600">
              Giới thiệu
            </a>
            <a href="/#tinh-nang" className="hover:text-sky-600">
              Tính năng AI
            </a>
            <a href="/#he-sinh-thai" className="hover:text-sky-600">
              Hệ sinh thái
            </a>
          </nav>

          <a
            href="/"
            className="px-5 py-2.5 rounded-xl bg-sky-50 text-sky-700 font-bold text-sm border border-sky-200 hover:bg-sky-100"
          >
            Trang chủ
          </a>
        </div>
      </header> */}
  <Header onOpenLogin={() => {}} />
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

          <div className="grid grid-cols-4 gap-3">
            {features.map((item) => (
              <div
                key={item.title}
                className="bg-white/80 rounded-2xl p-4 text-center shadow-sm border border-sky-100"
              >
                <div className="text-3xl mb-3">{item.icon}</div>
                <p className="font-bold text-slate-800 text-sm">
                  {item.title}
                </p>
                <p className="text-slate-500 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-3xl bg-gradient-to-br from-sky-100 to-blue-200 p-8">
            <div className="text-7xl mb-4">🤖 📚 🌎</div>
            <h3 className="text-xl font-bold text-blue-900">
              Cùng EduSpace khám phá tri thức
            </h3>
            <p className="text-blue-800 mt-2">
              Kết nối giáo viên, học sinh và phụ huynh
              trong một hệ sinh thái học tập thông minh.
            </p>
          </div>
        </section>

        {/* Login form */}
        <section className="w-full max-w-xl mx-auto">

          <div className="bg-white rounded-3xl shadow-xl shadow-blue-100/70 border border-sky-100 p-7 sm:p-10">

            <div className="text-center mb-8">
              <img
                src={logoImg}
                alt="EduSpace"
                className="h-20 mx-auto object-contain mb-4"
              />

              <h2 className="text-3xl font-extrabold text-slate-900">
                Đăng nhập EduSpace
              </h2>

              <p className="text-slate-500 mt-2">
                Bắt đầu hành trình học tập thông minh cùng chúng tôi!
              </p>
            </div>

            {/* Role information */}
            <div className="grid grid-cols-4 gap-2 mb-7">
              {[
                { label: "Admin", icon: ShieldCheck },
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
                  Tên đăng nhập hoặc Email
                </label>

                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />

                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nhập tên đăng nhập hoặc email"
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

            <div className="mt-7 pt-6 border-t border-slate-100">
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
        <Footer onOpenLogin={() => {}} />
    </div>
  );
}
