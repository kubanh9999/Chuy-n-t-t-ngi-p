
import {
  BookOpen, Users, ClipboardList, FileText,
  Clock, Plus, ArrowRight, Bot, CalendarDays
} from 'lucide-react';

export default function TeacherDashboard() {
  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-semibold text-blue-600">TEACHER SPACE</p>
        <h1 className="text-2xl font-extrabold text-slate-800 mt-1">Không gian giảng dạy</h1>
        <p className="text-sm text-slate-500 mt-2">Quản lý lớp học và đồng hành cùng học sinh.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          ['Lớp học của tôi', '06', BookOpen],
          ['Tổng học sinh', '180', Users],
          ['Bài tập đã giao', '24', ClipboardList],
          ['Bài cần chấm', '12', FileText],
        ].map(([label, value, Icon]: any) => (
          <div key={label} className="bg-white rounded-2xl border border-sky-100 p-5 shadow-sm">
            <div className="w-11 h-11 bg-sky-50 rounded-xl flex items-center justify-center">
              <Icon className="text-blue-600" size={22} />
            </div>
            <p className="text-sm text-slate-500 mt-4">{label}</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mt-1">{value}</h2>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-sky-100 p-6">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="font-bold text-lg text-slate-800">Lớp học của tôi</h2>
              <p className="text-sm text-slate-400 mt-1">Các lớp đang phụ trách</p>
            </div>
            <button className="text-blue-600 text-sm font-semibold">Xem tất cả</button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              ['Lớp 10A1', '35 học sinh', 'Toán học', 'bg-blue-100'],
              ['Lớp 10A2', '32 học sinh', 'Toán học', 'bg-emerald-100'],
              ['Lớp 11A1', '38 học sinh', 'Công nghệ', 'bg-violet-100'],
              ['Lớp 12A1', '40 học sinh', 'Công nghệ', 'bg-amber-100'],
            ].map((item) => (
              <div key={item[0]} className="border border-slate-100 rounded-xl p-4 hover:border-blue-200 transition">
                <div className={`w-10 h-10 ${item[3]} rounded-xl flex items-center justify-center`}>
                  <BookOpen className="text-blue-700" size={20} />
                </div>
                <h3 className="font-bold text-slate-800 mt-3">{item[0]}</h3>
                <p className="text-xs text-slate-500 mt-1">{item[1]}</p>
                <p className="text-xs text-blue-600 mt-2 font-semibold">{item[2]}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 p-6">
          <h2 className="font-bold text-lg text-slate-800">Công việc cần xử lý</h2>
          <div className="space-y-4 mt-5">
            {[
              ['Chấm bài tập lớp 10A1', '12 bài chưa chấm'],
              ['Chuẩn bị học liệu', 'Bài giảng tuần tới'],
              ['Theo dõi tiến độ', 'Lớp 11A1'],
            ].map((item) => (
              <div key={item[0]} className="p-4 bg-slate-50 rounded-xl">
                <p className="text-sm font-semibold text-slate-700">{item[0]}</p>
                <p className="text-xs text-slate-500 mt-2">{item[1]}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="bg-gradient-to-br from-blue-600 to-sky-500 rounded-2xl p-6 text-white">
          <Bot size={32} />
          <h3 className="text-lg font-bold mt-4">Trợ lý AI EduSpace</h3>
          <p className="text-sm text-blue-100 mt-2">Tạo học liệu, sinh đề và hỗ trợ chuẩn bị bài giảng.</p>
          <button className="mt-5 bg-white text-blue-700 rounded-xl px-4 py-2 text-sm font-bold">Khám phá AI</button>
        </div>

        <div className="bg-white border border-sky-100 rounded-2xl p-6">
          <CalendarDays className="text-blue-600" size={30} />
          <h3 className="font-bold text-slate-800 mt-4">Lịch giảng dạy</h3>
          <p className="text-sm text-slate-500 mt-2">Theo dõi lịch dạy và các hoạt động sắp tới.</p>
          <button className="mt-5 text-blue-600 text-sm font-bold flex items-center gap-2">Xem lịch <ArrowRight size={16}/></button>
        </div>
      </div>
    </div>
  );
}
