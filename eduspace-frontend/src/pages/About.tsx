import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Sparkles,
  BookOpenCheck,
  Bot,
  ShieldCheck,
  Cpu,
  FileSearch,
  BrainCircuit,
  RotateCcw,
  Layers,
  MessageCircleQuestion,
  ChevronRight,
  DatabaseZap,
  LineChart,
  LayoutDashboard,
  Settings2,
  CheckCircle2,
  ArrowUpRight,
  Presentation,
  GraduationCap,
  HeartHandshake,
  Rocket,
  X,
  CheckCircle,
} from 'lucide-react';
import Header, { type RoleKey } from '../components/Header';
import Footer from '../components/Footer';

type RoleFilter = 'all' | RoleKey;

interface ReplyOption {
  label: string;
  nextStep: number;
  correction?: string;
}

interface ScenarioStep {
  aiMessage: string;
  hint: string;
  options: ReplyOption[];
}

interface Scenario {
  subject: string;
  source: string;
  studentQuestion: string;
  steps: ScenarioStep[];
}

interface ChatMessage {
  role: 'student' | 'ai';
  text: string;
  hint?: string;
  source?: string;
}

const SOCRATIC_SCENARIOS: Scenario[] = [
  {
    subject: 'Lập trình & Giải thuật',
    source: 'Slide_DeQuy_UIT.pdf (Trang 12)',
    studentQuestion:
      'Hàm đệ quy tính giai thừa của em bị lỗi tràn bộ nhớ (Stack Overflow), AI sửa giúp em với!',
    steps: [
      {
        aiMessage:
          'Lỗi <strong>Stack Overflow</strong> xảy ra khi hàm gọi lại chính nó vô hạn lần mà không dừng lại được. Theo <em>Slide Đệ quy (tr.12)</em>, một hàm đệ quy hợp lệ luôn cần có 2 thành phần chính.',
        hint: 'Theo bạn, thành phần nào giúp hàm đệ quy biết lúc nào cần dừng lại thay vì gọi tiếp?',
        options: [
          {
            label: 'Điều kiện dừng (Base Case), ví dụ n == 0 hoặc n == 1',
            nextStep: 1,
          },
          {
            label: 'Vòng lặp for bên trong hàm đệ quy',
            nextStep: 1,
            correction:
              'Thực ra đệ quy thay thế cho vòng lặp nhờ lời gọi chính nó, điều giúp hàm dừng lại chính là <strong>Điều kiện dừng (Base Case)</strong>!',
          },
        ],
      },
      {
        aiMessage:
          'Chính xác! Khi <code>n == 0</code> hoặc <code>n == 1</code>, hàm trả về <code>1</code> để kết thúc chuỗi gọi. Tiếp theo, ở mỗi bước gọi đệ quy <code>fact(n)</code>, tham số truyền vào lần gọi kế tiếp phải thay đổi như thế nào để tiến dần về điều kiện dừng?',
        hint: 'Nếu ban đầu n = 5, lời gọi tiếp theo nên là fact(n + 1) hay fact(n - 1)?',
        options: [
          {
            label: 'Gọi fact(n - 1) để giá trị giảm dần về 1',
            nextStep: 2,
          },
          {
            label: 'Gọi fact(n + 1) để tính tăng dần',
            nextStep: 2,
            correction:
              'Nếu gọi fact(n + 1), n sẽ tăng mãi (5 → 6 → 7...) và không bao giờ chạm tới 1. Ta cần gọi <strong>fact(n - 1)</strong> để tiến dần về Base Case!',
          },
        ],
      },
      {
        aiMessage:
          'Tuyệt vời! Bạn đã tự tìm ra nguyên nhân gốc rễ rồi đấy: chỉ cần bổ sung <code>if (n <= 1) return 1;</code> ở đầu hàm và trả về <code>n * fact(n - 1)</code>. Bạn đã nắm chắc nguyên lý hoạt động của Call Stack chưa?',
        hint: 'Hoàn thành bước tư duy! Bạn có thể thử thêm các môn học khác ở cột bên trái.',
        options: [],
      },
    ],
  },
  {
    subject: 'Cơ sở Dữ liệu',
    source: 'GiaoTrinh_SQL_Ch3.pdf (Trang 45)',
    studentQuestion:
      'Khi nào em nên dùng LEFT JOIN thay vì INNER JOIN trong câu truy vấn thống kê sinh viên?',
    steps: [
      {
        aiMessage:
          'Một câu hỏi rất thực tế! Giả sử ta có bảng <strong>SINHVIEN</strong> (bên trái) và bảng <strong>DANGKY_MONHOC</strong> (bên phải).',
        hint: 'Nếu có một tân sinh viên mới nhập học và chưa đăng ký môn nào, INNER JOIN có hiển thị bạn sinh viên này không?',
        options: [
          {
            label: 'Không, INNER JOIN chỉ lấy những sinh viên có dữ liệu khớp ở cả 2 bảng',
            nextStep: 1,
          },
          {
            label: 'Có, INNER JOIN lấy tất cả sinh viên',
            nextStep: 1,
            correction:
              'Thực tế <strong>INNER JOIN</strong> chỉ trả về phần giao nhau (sinh viên đã có bản ghi đăng ký môn), nên tân sinh viên chưa đăng ký sẽ bị ẩn mất!',
          },
        ],
      },
      {
        aiMessage:
          "Chuẩn xác! Vậy nếu giảng viên yêu cầu: <em>'Liệt kê TẤT CẢ sinh viên của khoa kèm số môn đã đăng ký (kể cả người chưa đăng ký môn nào)'</em>, thì phép kết nào ở Chương 3 sẽ giữ lại toàn bộ bản ghi của bảng bên trái?",
        hint: 'Hãy chọn phép kết phù hợp với yêu cầu trên:',
        options: [
          {
            label: 'Dùng LEFT JOIN từ SINHVIEN sang DANGKY_MONHOC',
            nextStep: 2,
          },
        ],
      },
      {
        aiMessage:
          'Xuất sắc! <strong>LEFT JOIN</strong> sẽ giữ lại toàn bộ sinh viên từ bảng trái, và các cột của bảng phải sẽ mang giá trị <code>NULL</code> nếu sinh viên đó chưa đăng ký môn nào. Bạn đã phân biệt rất rõ bản chất hai phép kết này!',
        hint: 'Hoàn thành bước tư duy! Bạn có thể thử thêm tình huống khác.',
        options: [],
      },
    ],
  },
  {
    subject: 'Kinh tế Vi mô',
    source: 'BaiGiang_CungCau.docx (Mục 2.3)',
    studentQuestion:
      'Giá cà phê tăng mạnh thì đường cầu cà phê có dịch chuyển sang trái không ạ?',
    steps: [
      {
        aiMessage:
          "Đây là điểm rất hay nhầm lẫn trong Kinh tế Vi mô! Trong mục 2.3 của bài giảng, chúng ta phân biệt rõ giữa <strong>'sự di chuyển dọc theo đường cầu'</strong> và <strong>'sự dịch chuyển toàn bộ đường cầu'</strong>.",
        hint: "Theo bạn, yếu tố 'Giá của chính hàng hóa đó' (giá cà phê) làm thay đổi Lượng cầu (di chuyển dọc) hay làm dịch chuyển cả đường cầu?",
        options: [
          {
            label: 'Làm thay đổi Lượng cầu (di chuyển dọc theo đường cầu hiện tại)',
            nextStep: 1,
          },
          {
            label: 'Làm dịch chuyển cả đường cầu sang trái',
            nextStep: 1,
            correction:
              'Khi <strong>giá của chính hàng hóa</strong> thay đổi, đường cầu giữ nguyên vị trí, chỉ có điểm tiêu dùng <strong>di chuyển dọc theo đường cầu</strong> (giá tăng → lượng cầu giảm)!',
          },
        ],
      },
      {
        aiMessage:
          'Rất tốt! Vậy ngược lại, yếu tố nào dưới đây mới thực sự làm <strong>cả đường cầu cà phê dịch chuyển</strong> (ngay cả khi giá cà phê không đổi)?',
        hint: 'Chọn nhân tố ngoại sinh tác động đến cầu:',
        options: [
          {
            label: 'Thu nhập người tiêu dùng tăng hoặc giá trà (hàng thay thế) thay đổi',
            nextStep: 2,
          },
        ],
      },
      {
        aiMessage:
          'Chính xác hoàn toàn! Giá chính hàng hóa gây ra sự <em>di chuyển dọc</em>, còn các yếu tố như thu nhập, thị hiếu, giá hàng liên quan mới gây ra sự <em>dịch chuyển đường cầu</em>. Bạn nắm bài rất vững!',
        hint: 'Hoàn thành bước tư duy!',
        options: [],
      },
    ],
  },
];

const DEMO_ACCOUNTS: Record<RoleKey, { email: string; label: string; shortName: string; desc: string }> = {
  admin: {
    email: 'admin.citd@eduspace.uit.edu.vn',
    label: 'Quản trị viên (Admin)',
    shortName: 'Admin',
    desc: 'Quản trị hệ thống',
  },
  teacher: {
    email: 'giangvien.uit@eduspace.uit.edu.vn',
    label: 'Giảng viên (Teacher)',
    shortName: 'Giảng viên',
    desc: 'Quản lý lớp & RAG',
  },
  student: {
    email: 'student.demo@eduspace.uit.edu.vn',
    label: 'Học viên (Student)',
    shortName: 'Học viên',
    desc: 'Học cùng AI Socratic',
  },
  parent: {
    email: 'phuhuynh.demo@eduspace.uit.edu.vn',
    label: 'Phụ huynh (Parent)',
    shortName: 'Phụ huynh',
    desc: 'Theo dõi tiến độ con',
  },
};

const ROLE_TABS: { key: RoleFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả 4 vai trò' },
  { key: 'admin', label: 'Quản trị viên (Admin)' },
  { key: 'teacher', label: 'Giảng viên (Teacher)' },
  { key: 'student', label: 'Học viên (Student)' },
  { key: 'parent', label: 'Phụ huynh (Parent)' },
];

export default function LandingPage() {
  const [currentScenarioIdx, setCurrentScenarioIdx] = useState(0);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const first = SOCRATIC_SCENARIOS[0];
    return [
      { role: 'student', text: first.studentQuestion },
      {
        role: 'ai',
        text: first.steps[0].aiMessage,
        hint: first.steps[0].hint,
        source: first.source,
      },
    ];
  });

  const chatBoxRef = useRef<HTMLDivElement | null>(null);

  const [selectedRoleFilter, setSelectedRoleFilter] = useState<RoleFilter>('all');

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [selectedDemoRole, setSelectedDemoRole] = useState<RoleKey>('student');
  const [loginEmail, setLoginEmail] = useState(DEMO_ACCOUNTS.student.email);
  const [loginPassword, setLoginPassword] = useState('EduSpace@2026');
  const [loginFeedback, setLoginFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const selectScenario = (idx: number) => {
    setCurrentScenarioIdx(idx);
    setCurrentStepIdx(0);
    const scenario = SOCRATIC_SCENARIOS[idx];
    setChatHistory([
      { role: 'student', text: scenario.studentQuestion },
      {
        role: 'ai',
        text: scenario.steps[0].aiMessage,
        hint: scenario.steps[0].hint,
        source: scenario.source,
      },
    ]);
  };

  const handleStudentReply = (optionIdx: number) => {
    const scenario = SOCRATIC_SCENARIOS[currentScenarioIdx];
    const step = scenario.steps[currentStepIdx];
    const chosen = step.options[optionIdx];
    if (!chosen) return;

    const nextIdx = chosen.nextStep;
    const nextStepObj = scenario.steps[nextIdx];
    const aiText = chosen.correction
      ? `${chosen.correction}<br/><br/>${nextStepObj.aiMessage}`
      : nextStepObj.aiMessage;

    setCurrentStepIdx(nextIdx);
    setChatHistory((prev) => [
      ...prev,
      { role: 'student', text: chosen.label },
      {
        role: 'ai',
        text: aiText,
        hint: nextStepObj.hint,
        source: scenario.source,
      },
    ]);
  };

  const resetCurrentScenario = () => {
    selectScenario(currentScenarioIdx);
  };

  const openLoginModal = (role: RoleKey = 'student') => {
    setLoginFeedback(null);
    setIsLoginOpen(true);
    fillDemoAccount(role);
  };

  const closeLoginModal = () => {
    setIsLoginOpen(false);
  };

  const fillDemoAccount = (role: RoleKey) => {
    setSelectedDemoRole(role);
    const info = DEMO_ACCOUNTS[role] || DEMO_ACCOUNTS.student;
    setLoginEmail(info.email);
    setLoginPassword('EduSpace@2026');
  };

  const handleDemoLogin = (e: FormEvent) => {
    e.preventDefault();
    const info = DEMO_ACCOUNTS[selectedDemoRole];
    setLoginFeedback(
      `Xác thực thành công với quyền ${info.label}! Đang chuẩn bị không gian làm việc EduSpace...`
    );
  };

  const currentScenario = SOCRATIC_SCENARIOS[currentScenarioIdx];
  const currentStep = currentScenario.steps[currentStepIdx];

  const getRoleCardClass = (role: RoleKey, isFeaturedStudent = false) => {
    const base =
      'bg-white rounded-2xl p-7 border-2 transition-all duration-300 flex flex-col justify-between';
    if (selectedRoleFilter === 'all') {
      return isFeaturedStudent
        ? `${base} border-brand shadow-soft relative`
        : `${base} border-slate-200/80 shadow-card`;
    }
    if (selectedRoleFilter === role) {
      return `${base} ring-4 ring-brand/25 border-brand shadow-soft ${isFeaturedStudent ? 'relative' : ''}`;
    }
    return `${base} border-slate-200/80 shadow-card opacity-45 scale-[0.98] ${isFeaturedStudent ? 'relative' : ''}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header onOpenLogin={openLoginModal} />

      {/* ==================== 2. HERO SECTION ==================== */}
      <section id="tong-quan" className="bg-hero-pattern pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-surface border border-sky-200/80 text-navy font-semibold text-xs sm:text-sm shadow-sm">
                <span className="flex h-2 w-2 rounded-full bg-sky-600" />
                <span>Nền tảng Giáo dục Thông minh Thế hệ mới</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-navy leading-[1.18] tracking-tight">
                Khám phá tri thức, học tập chủ động cùng{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-sky-500">
                  Trợ lý AI Socratic
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                <strong className="text-navy font-semibold">EduSpace</strong> là hệ sinh thái lớp học thông minh tổng hợp, tích hợp công nghệ truy xuất tri thức chuẩn xác (
                <strong className="text-navy font-medium">RAG</strong>), phân tích dữ liệu học tập chuyên sâu và phân quyền quản lý 4 vai trò toàn diện.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <button
                  onClick={() => openLoginModal('student')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base shadow-glow transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Bắt đầu học ngay</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <a
                  href="#tinh-nang-ai"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white hover:bg-slate-50 text-navy font-bold text-base border-2 border-slate-200 hover:border-brand/40 transition-all duration-200"
                >
                  <Sparkles className="w-5 h-5 text-sky-600" />
                  <span>Khám phá tính năng</span>
                </a>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 max-w-md mx-auto lg:mx-0 border-t border-slate-200/80">
                <div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold text-navy">100%</div>
                  <div className="text-xs text-slate-500 mt-0.5">Bám sát giáo trình RAG</div>
                </div>
                <div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold text-sky-600">4 Vai trò</div>
                  <div className="text-xs text-slate-500 mt-0.5">Phân quyền RBAC chặt chẽ</div>
                </div>
                <div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold text-navy">24/7</div>
                  <div className="text-xs text-slate-500 mt-0.5">Gợi mở tư duy Socratic</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl animate-float">
                <div className="absolute -inset-3 bg-gradient-to-tr from-navy/10 via-brand/15 to-sky-300/20 rounded-[28px] blur-xl" />

                <div className="relative bg-white rounded-3xl border border-slate-200/90 shadow-soft overflow-hidden">
                  <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-rose-400" />
                      <span className="w-3 h-3 rounded-full bg-amber-400" />
                      <span className="w-3 h-3 rounded-full bg-emerald-400" />
                      <span className="ml-2 text-xs font-semibold text-slate-500">
                       
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200">
                      RAG Đã đồng bộ
                    </span>
                  </div>

                  <div className="p-5 bg-gradient-to-r from-navy to-navy-light text-black flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0">
                        <BookOpenCheck className="w-6 h-6 text-sky-600" />
                      </div>
                      <div>
                        <div className="text-xs text-sky-600 font-medium">
                          Chương 4 • Cây nhị phân tìm kiếm (BST)
                        </div>
                        <div className="font-display font-bold text-sm sm:text-base mt-0.5">
                          Thực hành tư duy cùng Trợ lý Socratic
                        </div>
                      </div>
                    </div>
                    <div className="hidden sm:flex flex-col items-end">
                      <span className="text-xs text-sky-600">Tiến độ chương</span>
                      <span className="font-display font-bold text-base text-black">78%</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-4 bg-slate-50/60">
                    <div className="flex items-start justify-end gap-3">
                      <div className="bg-navy text-black px-4 py-3 rounded-2xl rounded-tr-sm text-sm max-w-[82%] shadow-sm">
                        Thầy ơi, em muốn xóa một nút có đủ 2 con trong cây BST thì làm sao ạ? Cho em xin code luôn với!
                      </div>
                      <div className="w-8 h-8 rounded-full bg-sky-100 text-navy font-bold text-xs flex items-center justify-center shrink-0 border border-sky-200">
                        HV
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-600 to-navy text-black flex items-center justify-center shrink-0 shadow-sm">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div className="bg-white border border-slate-200/90 px-4 py-3.5 rounded-2xl rounded-tl-sm text-sm text-slate-700 space-y-2.5 shadow-card max-w-[88%]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-600 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> Trợ lý AI Socratic
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-brand-surface text-brand-dark font-medium">
                           
                          </span>
                        </div>
                        <p className="leading-relaxed">
                          Mình sẽ cùng nhau tìm ra cách giải để bạn nắm vững bản chất nhé! Khi xóa một nút có{' '}
                          <strong>2 cây con</strong>, ta cần chọn một nút thay thế để vẫn giữ nguyên tính chất của cây BST.
                        </p>
                        <div className="p-3 rounded-xl bg-brand-surface/80 border border-sky-200/70 text-navy font-medium text-[13px]">
                          💡 <strong>Câu hỏi gợi mở:</strong> Theo giáo trình trang 18, phần tử nào ở{' '}
                          <em>cây con bên phải</em> sẽ lớn hơn mọi nút bên trái nhưng nhỏ hơn các nút còn lại bên phải?
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-white border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Chống chép bài thụ động • Khuyến khích tự giải quyết vấn đề
                    </span>
                    <a href="#trai-nghiem-ai" className="text-sky-600 font-semibold hover:underline">
                      Thử ngay →
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. KHU VỰC TRẢI NGHIỆM TƯƠNG TÁC (SOCRATIC AI DEMO) ==================== */}
      <section id="trai-nghiem-ai" className="py-20 bg-slate-50 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-surface text-sky-600 font-bold text-xs uppercase tracking-wider border border-sky-200">
              <Cpu className="w-3.5 h-3.5" /> Trải nghiệm tương tác trực tiếp
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy">
              Trợ lý AI Socratic hoạt động như thế nào?
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              Thay vì đưa đáp án có sẵn khiến học viên ỷ lại, AI của EduSpace truy xuất giáo trình chính thống (RAG) và đặt câu hỏi dẫn dắt từng bước. Hãy chọn một tình huống bên dưới để trải nghiệm!
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-card space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-navy">1. Chọn câu hỏi học viên</h3>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
                    3 môn học mẫu
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  Bấm vào một câu hỏi dưới đây để quan sát cách AI Socratic phản hồi theo từng bước tư duy:
                </p>

                {SOCRATIC_SCENARIOS.map((sc, idx) => {
                  const isActive = currentScenarioIdx === idx;
                  const subjectColors = ['text-sky-600', 'text-emerald-600', 'text-indigo-600'];
                  return (
                    <button
                      key={sc.subject}
                      onClick={() => selectScenario(idx)}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer group ${
                        isActive
                          ? 'border-brand bg-brand-surface/70'
                          : 'border-slate-200 hover:border-brand/50 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-xs font-bold uppercase tracking-wide ${subjectColors[idx] ?? 'text-sky-600'}`}>
                          {sc.subject}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                          {sc.source.split(' (')[0]}
                        </span>
                      </div>
                      <div className="font-semibold text-navy text-sm sm:text-[15px] group-hover:text-sky-600 transition-colors">
                        &ldquo;{sc.studentQuestion}&rdquo;
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-navy text-black flex items-center justify-center shrink-0 mt-0.5">
                  <FileSearch className="w-5 h-5 text-sky-600" />
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-navy block text-sm mb-0.5">Công nghệ RAG Tri thức Đóng</strong>
                  AI chỉ trích xuất kiến thức từ kho tài liệu do Giảng viên tải lên lớp học, đính kèm số trang trích dẫn và tuyệt đối không bịa đặt thông tin.
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-soft flex flex-col overflow-hidden">
              <div className="px-6 py-4 bg-navy text-black flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-600 flex items-center justify-center shadow-inner">
                    <BrainCircuit className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-base">EduSpace Socratic Mentor</div>
                    <div className="text-xs text-sky-600 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Chế độ gợi mở tư duy từng bước • Không giải hộ
                    </div>
                  </div>
                </div>
                <button
                  onClick={resetCurrentScenario}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-black transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Bắt đầu lại cuộc hội thoại"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm mới</span>
                </button>
              </div>

              <div
                ref={chatBoxRef}
                className="p-6 space-y-4 flex-1 min-h-[340px] max-h-[430px] overflow-y-auto chat-scroll bg-slate-50/50"
              >
                {chatHistory.map((msg, i) =>
                  msg.role === 'student' ? (
                    <div key={i} className="flex items-start justify-end gap-3">
                      <div className="bg-navy text-black px-4 py-3 rounded-2xl rounded-tr-sm text-sm max-w-[82%] shadow-sm leading-relaxed">
                        {msg.text}
                      </div>
                      <div className="w-8 h-8 rounded-full bg-sky-100 text-navy font-bold text-xs flex items-center justify-center shrink-0 border border-sky-200">
                        HV
                      </div>
                    </div>
                  ) : (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-600 to-navy text-black flex items-center justify-center shrink-0 shadow-sm">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div className="bg-white border border-slate-200/90 px-4 py-3.5 rounded-2xl rounded-tl-sm text-sm text-slate-700 space-y-2.5 shadow-card max-w-[88%]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-600">Trợ lý AI Socratic</span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-brand-surface text-sky-600-dark font-medium">
                            Nguồn: {msg.source}
                          </span>
                        </div>
                        <p className="leading-relaxed" dangerouslySetInnerHTML={{ __html: msg.text }} />
                        {msg.hint && (
                          <div className="p-3 rounded-xl bg-brand-surface/80 border border-sky-200/70 text-navy font-medium text-[13px]">
                            💡 <strong>Gợi mở:</strong> {msg.hint}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className="p-4 sm:p-5 bg-white border-t border-slate-200/80">
                {currentStep.options && currentStep.options.length > 0 ? (
                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-2.5">
                      Chọn hướng trả lời của bạn để tiếp tục:
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      {currentStep.options.map((opt, idx) => (
                        <button
                          key={opt.label}
                          onClick={() => handleStudentReply(idx)}
                          className="flex-1 text-left px-4 py-3 rounded-xl border border-sky-200 bg-brand-surface/60 hover:bg-brand hover:text-black text-navy font-semibold text-xs sm:text-sm transition-all cursor-pointer"
                        >
                          → {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 px-4 py-3 rounded-2xl">
                    <span className="text-xs sm:text-sm font-semibold text-emerald-800">
                      🎉 Bạn đã hoàn thành chuỗi gợi mở tư duy Socratic cho câu hỏi này!
                    </span>
                    <button
                      onClick={resetCurrentScenario}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      Thử lại từ đầu
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 4. 4 TÍNH NĂNG CỐT LÕI ==================== */}
      <section id="tinh-nang-ai" className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-surface text-navy font-bold text-xs uppercase tracking-wider border border-sky-200">
              <Layers className="w-3.5 h-3.5 text-sky-600" /> Kiến trúc Công nghệ Cốt lõi
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy">
              4 Trụ cột của Hệ sinh thái EduSpace
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              Kết hợp trí tuệ nhân tạo sư phạm với hệ thống quản trị lớp học hiện đại, mang lại hiệu quả thực chất cho cả người dạy và người học.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            <div className="group bg-white rounded-2xl p-7 border border-slate-200/90 shadow-card hover:shadow-soft hover:border-brand/50 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-brand-surface text-sky-600 flex items-center justify-center mb-6 group-hover:bg-brand hover:bg-sky-700 transition-colors duration-300">
                  <MessageCircleQuestion className="w-7 h-7" />
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-3 group-hover:text-sky-600 transition-colors">
                  Trợ lý AI Socratic
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Gợi mở tư duy phản biện, hướng dẫn giải quyết vấn đề từng bước bằng câu hỏi dẫn dắt thay vì đưa đáp án có sẵn.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-sky-600">
                <span>Phát triển tư duy chủ động</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </div>

            <div className="group bg-white rounded-2xl p-7 border border-slate-200/90 shadow-card hover:shadow-soft hover:border-brand/50 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-sky-50 text-navy flex items-center justify-center mb-6 group-hover:bg-navy hover:bg-sky-700 transition-colors duration-300">
                  <DatabaseZap className="w-7 h-7" />
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-3 group-hover:text-sky-600 transition-colors">
                  Tri thức chuẩn xác với RAG
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Trích xuất thông tin trực tiếp từ giáo trình, slide bài giảng của giảng viên (Retrieval-Augmented Generation), hạn chế ảo giác AI.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-navy">
                <span>Trích dẫn nguồn minh bạch</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </div>

            <div className="group bg-white rounded-2xl p-7 border border-slate-200/90 shadow-card hover:shadow-soft hover:border-brand/50 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-brand-surface text-sky-600 flex items-center justify-center mb-6 group-hover:bg-brand hover:bg-sky-700 transition-colors duration-300">
                  <LineChart className="w-7 h-7" />
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-3 group-hover:text-sky-600 transition-colors">
                  Phân tích Học tập
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Hệ thống Learning Analytics theo dõi tiến độ, phát hiện sớm lỗ hổng kiến thức và đề xuất lộ trình ôn tập cá nhân hóa theo thời gian thực.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-sky-600">
                <span>Dữ liệu trực quan thời gian thực</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </div>

            <div className="group bg-white rounded-2xl p-7 border border-slate-200/90 shadow-card hover:shadow-soft hover:border-brand/50 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-sky-50 text-navy flex items-center justify-center mb-6 group-hover:bg-navy hover:bg-sky-700 transition-colors duration-300">
                  <LayoutDashboard className="w-7 h-7" />
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-3 group-hover:text-sky-600 transition-colors">
                  Lớp học Thông minh Tổng hợp
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Quản lý bài giảng, giao bài tập, tổ chức kiểm tra đánh giá và tương tác đa chiều liền mạch trên một không gian số duy nhất.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-navy">
                <span>All-in-One Smart Classroom</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 5. HỆ THỐNG PHÂN QUYỀN TOÀN DIỆN (4-ROLE RBAC) ==================== */}
      <section id="phan-quyen" className="py-20 lg:py-24 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-navy font-bold text-xs uppercase tracking-wider border border-slate-200 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" /> Phân quyền Truy cập RBAC Toàn diện
            </span>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy">
              Kết nối chặt chẽ 4 Vai trò trong Giáo dục
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              Mỗi đối tượng người dùng sở hữu không gian làm việc, quyền hạn và công cụ chuyên biệt được thiết kế tối ưu cho mục tiêu của mình.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-10" role="tablist">
            {ROLE_TABS.map((t) => {
              const active = selectedRoleFilter === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setSelectedRoleFilter(t.key)}
                  className={`px-5 py-2.5 rounded-xl text-sm transition-all cursor-pointer ${
                    active
                      ? 'bg-navy text-black shadow-sm font-bold'
                      : 'bg-white text-slate-600 hover:text-navy border border-slate-200 font-semibold'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className={getRoleCardClass('admin')}>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-navy text-white flex items-center justify-center">
                    <Settings2 className="w-6 h-6 text-sky-300" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-navy font-bold text-xs">
                    ADMIN
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-2">Quản trị viên</h3>
                <p className="text-slate-600 text-sm mb-5 leading-relaxed">
                  Điều phối toàn bộ hệ thống, đảm bảo an toàn dữ liệu và vận hành hạ tầng AI ổn định.
                </p>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>Quản lý tài khoản người dùng &amp; phân quyền RBAC chi tiết</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>Giám sát tài nguyên hệ thống &amp; nhật ký truy cập</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Kiểm duyệt &amp; quản trị kho tri thức RAG chung</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => openLoginModal('admin')}
                className="mt-7 w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-sky-600 text-navy hover:text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Dùng thử vai trò Admin</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className={getRoleCardClass('teacher')}>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center">
                    <Presentation className="w-6 h-6" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-brand-surface text-brand font-bold text-xs">
                    TEACHER
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-2">Giảng viên</h3>
                <p className="text-slate-600 text-sm mb-5 leading-relaxed">
                  Làm chủ không gian giảng dạy số, huấn luyện AI theo giáo trình riêng và đánh giá chính xác.
                </p>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Tạo lớp học, tổ chức học liệu và giao bài tập/kiểm tra</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Tải lên giáo trình PDF/Docx để nạp tri thức cho AI (RAG)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Xem báo cáo phân tích năng lực &amp; điểm yếu từng học viên</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => openLoginModal('teacher')}
                className="mt-7 w-full py-3 px-4 rounded-xl bg-brand-surface hover:bg-sky-600 text-brand hover:text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Dùng thử vai trò Giảng viên</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className={getRoleCardClass('student', true)}>
              <div className="absolute -top5 right-5 px-3 py-0.5 rounded-full bg-brand text-black text-[11px] font-bold shadow-sm">
                Trải nghiệm chính
              </div>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-600 to-navy text-white flex items-center justify-center">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  {/* <span className="px-3 py-1 rounded-full bg-brand-surface text-navy font-bold text-xs">
                    STUDENT
                  </span> */}
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-2">Học viên</h3>
                <p className="text-slate-600 text-sm mb-5 leading-relaxed">
                  Học tập chủ động mọi lúc mọi nơi với người bạn đồng hành AI thông minh, bám sát môn học.
                </p>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Tham gia lớp học, xem bài giảng và nộp bài trực tuyến</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Hỏi đáp 24/7 với Trợ lý AI Socratic gợi mở từng bước</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Làm bài luyện tập thích ứng &amp; theo dõi tiến độ cá nhân</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => openLoginModal('student')}
                className="mt-7 w-full py-3 px-4 rounded-xl bg-brand hover:bg-sky-700 hover:text-white text-black font-bold text-sm shadow-glow transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Dùng thử vai trò Học viên</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className={getRoleCardClass('parent')}>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-100 text-navy flex items-center justify-center">
                    <HeartHandshake className="w-6 h-6 text-brand" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-navy font-bold text-xs">
                    PARENT
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-navy mb-2">Phụ huynh</h3>
                <p className="text-slate-600 text-sm mb-5 leading-relaxed">
                  Cầu nối minh bạch giữa gia đình và nhà trường, thấu hiểu quá trình nỗ lực của con em.
                </p>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Theo dõi tình hình chuyên cần &amp; lịch học theo thời gian thực</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Xem kết quả học tập, nhận xét định kỳ từ giảng viên</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <span>Nhận thông báo tiến độ &amp; đồng hành khích lệ con kịp thời</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => openLoginModal('parent')}
                className="mt-7 w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-navy text-navy hover:text-white hover:bg-sky-600 font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Dùng thử vai trò Phụ huynh</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== CALL TO ACTION BANNER ==================== */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl bg-gradient-to-r from-navy via-navy-light to-brand p-8 sm:p-12 lg:p-14 text-white overflow-hidden shadow-soft">
            <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full border-[24px] border-white/10 pointer-events-none" />
            <div className="absolute right-20 -bottom-24 w-56 h-56 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left">
              <div className="max-w-2xl space-y-3">
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight text-black">
                  Sẵn sàng trải nghiệm không gian học tập thông minh cùng EduSpace?
                </h2>
                <p className="text-sky-600 text-base sm:text-lg">
                  Đăng nhập ngay với tài khoản trải nghiệm nhanh cho 4 vai trò để khám phá toàn bộ tính năng của hệ thống.
                </p>
              </div>
              <div className="shrink-0">
                <button
                  onClick={() => openLoginModal('student')}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-white hover:bg-sky-100 text-navy font-extrabold text-black shadow-lg transition-all duration-200 hover:scale-105 cursor-pointer"
                >
                  <Rocket className="w-5 h-5 text-brand" />
                  <span>Truy cập Hệ thống Demo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer onOpenLogin={openLoginModal} />

      {/* ==================== MODAL ĐĂNG NHẬP DEMO 4 VAI TRÒ ==================== */}
      {isLoginOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLoginModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 bg-gradient-to-r from-navy to-brand text-white flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-extrabold">Đăng nhập EduSpace</h3>
                <p className="text-xs text-sky-100 mt-0.5">
                  Chọn nhanh 1 trong 4 vai trò Demo hoặc nhập tài khoản
                </p>
              </div>
              <button
                onClick={closeLoginModal}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Đóng cửa sổ"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  1. Chọn nhanh vai trò trải nghiệm (1-Click Demo)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { key: 'admin', icon: Settings2, badgeClass: 'bg-navy text-sky-300' },
                      { key: 'teacher', icon: Presentation, badgeClass: 'bg-brand text-white' },
                      {
                        key: 'student',
                        icon: GraduationCap,
                        badgeClass: 'bg-gradient-to-br from-sky-600 to-navy text-white',
                      },
                      { key: 'parent', icon: HeartHandshake, badgeClass: 'bg-sky-100 text-brand' },
                    ] as const
                  ).map(({ key, icon: Icon, badgeClass }) => {
                    const isSelected = selectedDemoRole === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => fillDemoAccount(key)}
                        className={`flex items-center gap-2.5 p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-brand bg-brand-surface/70'
                            : 'border-slate-200 hover:border-brand'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${badgeClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-navy">
                            {DEMO_ACCOUNTS[key].shortName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {DEMO_ACCOUNTS[key].desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleDemoLogin} className="space-y-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email đăng nhập
                  </label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-navy font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu</label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-navy font-medium focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                {loginFeedback && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2.5">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{loginFeedback}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-brand hover:bg-sky-700 text-white font-bold text-sm shadow-glow transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Vào không gian làm việc</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}