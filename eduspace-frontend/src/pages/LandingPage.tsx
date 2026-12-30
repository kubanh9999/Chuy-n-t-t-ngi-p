import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../pages/Header';
import Footer from '../pages/Footer';
import {
  Bot,
  BookOpen,
  Sparkles,
  BarChart3,
  ShieldCheck,
  Users,
  GraduationCap,
  CheckCircle2,
  ArrowRight,
  Lightbulb,
  RotateCcw,

  Layers,
} from 'lucide-react';

const INTERACTIVE_CHOICES = [
  {
    id: 'A',
    text: 'Đưa ngay đáp án hoàn chỉnh để học sinh chép cho nhanh',
    isCorrect: false,
    feedback: 'Chưa chính xác! Nếu chỉ đưa đáp án sẵn, học sinh sẽ mất đi cơ hội tự suy luận.',
  },
  {
    id: 'B',
    text: 'Đặt câu hỏi gợi mở từng bước dựa trên tài liệu giáo viên đã tải lên',
    isCorrect: true,
    feedback: 'Chính xác! Socratic AI Tutor trích xuất đúng giáo trình của lớp (RAG) và dẫn dắt tư duy từng bước.',
  },
  {
    id: 'C',
    text: 'Tìm kiếm ngẫu nhiên trên Internet không cần kiểm chứng nguồn',
    isCorrect: false,
    feedback: 'Chưa đúng! Nguồn mở dễ gây sai lệch kiến thức so với chương trình học trên lớp.',
  },
];

const CORE_PILLARS = [
  {
    badge: 'RAG + Vector DB',
    title: 'Trợ lý Socratic AI Tutor 24/7',
    desc: 'Học sinh hỏi đáp trực tiếp dựa trên tài liệu môn học (PDF, Slide, Giáo trình) của lớp. AI phản hồi theo phương pháp gợi mở tư duy, nói không với bịa đặt thông tin.',
    icon: Bot,
  },
  {
    badge: 'AI Generator',
    title: 'Tự động sinh học liệu & đề kiểm tra',
    desc: 'Giáo viên chỉ cần tải bài giảng lên, hệ thống tự động tạo ngân hàng câu hỏi trắc nghiệm, tự luận và hỗ trợ chấm điểm kèm nhận xét chi tiết.',
    icon: Sparkles,
  },
  {
    badge: 'Learning Analytics',
    title: 'Phân tích năng lực & cảnh báo sớm',
    desc: 'Theo dõi điểm số, tần suất nộp bài và mức độ tương tác theo thời gian thực, tự động gửi cảnh báo sớm khi học sinh có dấu hiệu sa sút.',
    icon: BarChart3,
  },
];

const ECOSYSTEM_ROLES = [
  {
    title: 'Giáo viên',
    desc: 'Quản lý lớp được phân công, đăng tải học liệu RAG, giao bài tập, soạn đề AI và theo dõi báo cáo lớp học.',
    icon: BookOpen,
  },
  {
    title: 'Học sinh',
    desc: 'Tham gia lớp nhanh chóng, làm bài tập trực tuyến và luyện tư duy 24/7 cùng Trợ lý AI cá nhân hóa.',
    icon: GraduationCap,
  },
  {
    title: 'Phụ huynh',
    desc: 'Nắm bắt bảng điểm, tỷ lệ hoàn thành bài tập và nhận thông báo cảnh báo tiến độ học tập của con.',
    icon: Users,
  },
  {
    title: 'Quản trị viên',
    desc: 'Quản lý toàn bộ tài khoản, phân quyền RBAC 4 cấp và giám sát tài nguyên vận hành hệ thống.',
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const currentOption = INTERACTIVE_CHOICES.find((c) => c.id === selectedChoice);

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      {/* Thanh điều hướng trên cùng */}
   <Header />

      {/* Hero Section */}
      <section id="gioi-thieu" className="bg-gradient-to-b from-sky-50/90 via-white to-white pt-14 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Cột trái: Thông điệp chính */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100/80 border border-sky-200 text-sky-800 text-xs font-bold mb-6">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              TIỂU HỌC · THCS · THPT
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              Học tập chủ động,{' '}
              <span className="text-sky-600">gợi mở tư duy</span>{' '}
              cùng Trợ lý AI.
            </h1>

            <p className="mt-5 text-lg text-slate-600 leading-relaxed">
              <strong>EduSpace</strong> đồng hành cùng học sinh từ lớp 1 đến lớp 12. Trợ lý{' '}
              <strong>Socratic AI Tutor</strong> bám sát học liệu chuẩn của từng lớp học, giúp giáo viên tối ưu giảng dạy, học sinh hiểu sâu bản chất và phụ huynh đồng hành sát sao.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-base text-white bg-sky-600 hover:bg-sky-500 border-b-4 border-blue-800 active:border-b-0 active:translate-y-0.5 shadow-lg shadow-sky-200 transition"
              >
                Bắt đầu học ngay <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#tinh-nang"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-base text-sky-700 bg-white hover:bg-sky-50 border-2 border-sky-200 transition"
              >
                Tìm hiểu thêm
              </a>
              <Link
                to="/tuyen-sinh"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-base text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-200 transition"
              >
                Nộp hồ sơ tuyển sinh <ArrowRight className="w-5 h-5" />
              </Link>
            </div>

            <div className="mt-8 flex items-center gap-6 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600" /> Bám sát học liệu lớp học
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600" /> Hỗ trợ học tập 24/7
              </span>
            </div>
          </div>

          {/* Cột phải: Thẻ tương tác thử nghiệm */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-2xl shadow-sky-900/15 border border-slate-800">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-400" />
                  <span className="w-3 h-3 rounded-full bg-amber-400" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-bold text-sky-400 tracking-wide uppercase">
                    Trải nghiệm thử • Socratic AI
                  </span>
                </div>
                {selectedChoice && (
                  <button
                    onClick={() => setSelectedChoice(null)}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Thử lại
                  </button>
                )}
              </div>

              <div className="bg-slate-800/80 rounded-2xl p-4 mb-5 border border-slate-700/80">
                <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 mb-1.5">
                  <Lightbulb className="w-4 h-4" /> Câu hỏi tương tác nhanh:
                </div>
                <p className="text-sm sm:text-base font-medium text-slate-100 leading-relaxed">
                  Khi học sinh gặp bài tập khó trên EduSpace, Trợ lý Socratic AI sẽ hỗ trợ theo cách nào?
                </p>
              </div>

              <div className="space-y-2.5">
                {INTERACTIVE_CHOICES.map((item) => {
                  const isSelected = selectedChoice === item.id;
                  let btnStyle =
                    'bg-slate-800/60 border-slate-700 hover:border-sky-500 text-slate-200';
                  if (isSelected) {
                    btnStyle = item.isCorrect
                      ? 'bg-sky-600/25 border-sky-400 text-white'
                      : 'bg-rose-500/20 border-rose-400 text-rose-100';
                  }

                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedChoice(item.id)}
                      className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-start gap-3 cursor-pointer ${btnStyle}`}
                    >
                      <span className="w-6 h-6 rounded-lg bg-slate-700 text-sky-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {item.id}
                      </span>
                      <span className="text-sm font-medium leading-snug">{item.text}</span>
                    </button>
                  );
                })}
              </div>

              {currentOption && (
                <div
                  className={`mt-4 p-3.5 rounded-xl text-xs sm:text-sm font-medium leading-relaxed ${
                    currentOption.isCorrect
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                      : 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                  }`}
                >
                  {currentOption.feedback}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Tính năng nổi bật */}
      <section id="tinh-nang" className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-extrabold uppercase tracking-widest text-sky-600">
            CÔNG NGHỆ GIÁO DỤC HIỆN ĐẠI
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">
            Mọi công cụ cần thiết cho lớp học thông minh
          </h2>
          <p className="text-slate-600 mt-3">
            Kết hợp cơ sở dữ liệu tri thức chuyên biệt và trí tuệ nhân tạo để cá nhân hóa lộ trình học tập của từng học sinh.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {CORE_PILLARS.map(({ badge, title, desc, icon: Icon }) => (
            <div
              key={title}
              className="rounded-3xl p-7 bg-white border-2 border-sky-100 hover:border-sky-400 hover:shadow-xl hover:shadow-sky-100/60 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center shadow-sm">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                    {badge}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{title}</h3>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">{desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-bold text-sky-600">
                <Layers className="w-4 h-4" /> Tích hợp đồng bộ trên EduSpace
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Hệ sinh thái 4 đối tượng */}
      <section id="he-sinh-thai" className="py-20 bg-sky-50/70 border-y border-sky-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-extrabold uppercase tracking-widest text-sky-600">
              KẾT NỐI TOÀN DIỆN
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">
              Không gian làm việc tối ưu cho từng thành viên
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ECOSYSTEM_ROLES.map(({ title, desc, icon: Icon }) => (
              <div
                key={title}
                className="bg-white rounded-2xl p-6 border border-sky-100 shadow-xs hover:shadow-md transition"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner cuối trang */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-sky-600 via-blue-600 to-blue-800 p-8 sm:p-14 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl shadow-blue-900/15">
          <div className="max-w-xl">
            <h2 className="text-3xl font-extrabold">Sẵn sàng trải nghiệm EduSpace?</h2>
            <p className="text-sky-100 mt-3 text-base leading-relaxed">
              Đăng nhập ngay để khám phá không gian lớp học số thông minh và Trợ lý AI gợi mở tư duy.
            </p>
          </div>
          <Link
            to="/login"
            className="shrink-0 inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white text-blue-700 hover:bg-sky-50 font-extrabold text-base border-b-4 border-sky-200 active:border-b-0 transition"
          >
            Đăng nhập hệ thống <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      {/* <footer className="mt-auto bg-slate-950 text-slate-300 py-10 border-t border-slate-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white px-3 py-1.5 rounded-xl">
              <img
                src={logoImg}
                alt="EduSpace"
                className="h-9 w-auto object-contain"
              />
            </div>
            <span className="text-xs text-slate-400">
              Hệ sinh thái Lớp học Thông minh tích hợp Trợ lý AI
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <FileText className="w-4 h-4 text-sky-400" />
            <span>Đồ án Tốt nghiệp CNTT • CITD — UIT</span>
          </div>
        </div>
      </footer> */}
        <Footer onOpenLogin={() => window.location.assign("/login")} />
    </div>
  );
}
