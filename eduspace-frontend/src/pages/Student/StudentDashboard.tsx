
import {
  BookOpen, ClipboardList, Award, Bot,
  Clock, CheckCircle2, CalendarDays, Sparkles
} from 'lucide-react';

export default function StudentDashboard() {
  return (
    <div className="space-y-7">
      <div className="bg-gradient-to-r from-blue-600 to-sky-500 rounded-3xl p-8 text-white">
        <Sparkles size={25} />
        <h1 className="text-2xl font-extrabold mt-4">Chào mừng bạn đến EduSpace! 👋</h1>
        <p className="text-blue-100 mt-2">Hãy tiếp tục hành trình khám phá tri thức của mình hôm nay.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          ['Lớp học', '05', BookOpen],
          ['Bài tập hoàn thành', '18', CheckCircle2],
          ['Bài tập cần làm', '04', ClipboardList],
          ['Điểm trung bình', '8.5', Award],
        ].map(([label, value, Icon]: any) => (
          <div key={label} className="bg-white rounded-2xl border border-sky-100 p-5">
            <Icon className="text-blue-600" size={25}/>
            <p className="text-sm text-slate-500 mt-4">{label}</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mt-1">{value}</h2>
          </div>
        ))}
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-sky-100 p-6">
          <h2 className="font-bold text-lg text-slate-800">Bài tập cần hoàn thành</h2>
          <p className="text-sm text-slate-400 mt-1">Đừng quên thời hạn nộp bài nhé!</p>

          <div className="space-y-4 mt-6">
            {[
              ['Bài tập Toán học', 'Giáo viên: Nguyễn Văn A', 'Ngày mai'],
              ['Bài tập Công nghệ', 'Giáo viên: Trần Thị B', '20/12/2026'],
              ['Kiểm tra kiến thức', 'Giáo viên: Lê Văn C', '25/12/2026'],
            ].map((item) => (
              <div key={item[0]} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <h3 className="font-semibold text-slate-800">{item[0]}</h3>
                  <p className="text-xs text-slate-500 mt-1">{item[1]}</p>
                </div>
                <span className="text-xs font-bold text-amber-700 bg-amber-100 rounded-lg px-3 py-2">{item[2]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 p-6">
          <h2 className="font-bold text-lg text-slate-800">Tiến độ học tập</h2>
          <div className="mt-7 flex justify-center">
            <div className="w-36 h-36 rounded-full border-[12px] border-sky-100 border-t-blue-600 border-r-blue-600 flex items-center justify-center">
              <div className="text-center">
                <p className="text-3xl font-extrabold text-blue-700">75%</p>
                <p className="text-xs text-slate-400">Hoàn thành</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-center text-slate-500 mt-6">Bạn đang có tiến độ học tập tốt!</p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-sky-500 rounded-2xl p-7 text-white">
        <Bot size={35}/>
        <h2 className="text-xl font-bold mt-4">Socratic AI Tutor</h2>
        <p className="text-sm text-blue-100 mt-2">Đặt câu hỏi, khám phá kiến thức và nhận gợi ý học tập từ AI.</p>
        <button className="mt-5 bg-white text-blue-700 px-5 py-3 rounded-xl text-sm font-bold">Bắt đầu học cùng AI</button>
      </div>
    </div>
  );
}
