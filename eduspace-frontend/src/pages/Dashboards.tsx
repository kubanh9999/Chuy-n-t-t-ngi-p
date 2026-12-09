function StatCard({ title, value, sub }: { title: string; value: string; sub: string }) {
  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
      <div className="text-sm text-slate-500">{title}</div>
      <div className="text-2xl font-bold text-slate-900 mt-1">{value}</div>
      <div className="text-xs text-emerald-600 mt-1">{sub}</div>
    </div>
  );
}

export function AdminDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Admin Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Tổng tài khoản" value="1,248" sub="4 nhóm quyền RBAC đang hoạt động" />
        <StatCard title="Lớp học đang mở" value="42" sub="18 giáo viên phụ trách" />
        <StatCard title="Tài liệu đã Vector hóa (RAG)" value="315 file" sub="Đồng bộ ChromaDB 100%" />
      </div>
    </div>
  );
}

export function TeacherDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Teacher Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Lớp đang giảng dạy" value="4 lớp" sub="Mã tham gia tự động" />
        <StatCard title="Bài tập chờ chấm" value="18 bài" sub="AI đã gợi ý nhận xét" />
        <StatCard title="Cảnh báo học lực" value="3 học sinh" sub="Cần hỗ trợ tuần này" />
      </div>
    </div>
  );
}

export function StudentDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Student Dashboard & Socratic AI Tutor</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard title="Bài tập sắp đến hạn" value="2 bài" sub="Toán rời rạc, Cấu trúc dữ liệu" />
        <StatCard title="Phiên hỏi đáp AI Tutor" value="12 phiên" sub="Gợi mở tư duy theo học liệu lớp" />
      </div>
    </div>
  );
}

export function ParentDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Parent Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Điểm trung bình của con" value="8.4 / 10" sub="Tăng 0.5 điểm so với tháng trước" />
        <StatCard title="Tỷ lệ nộp bài đúng hạn" value="95%" sub="19/20 bài tập đã hoàn thành" />
        <StatCard title="Mức độ rủi ro học lực" value="An toàn" sub="Không có cảnh báo bất thường" />
      </div>
    </div>
  );
}