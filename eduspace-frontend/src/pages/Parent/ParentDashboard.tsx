
import {
  Users, BookOpen, Award, AlertCircle,
  CalendarDays, TrendingUp, Bell, FileText
} from 'lucide-react';

export default function ParentDashboard() {
  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-semibold text-blue-600">PARENT PORTAL</p>
        <h1 className="text-2xl font-extrabold text-slate-800 mt-1">Theo dõi học tập của con</h1>
        <p className="text-sm text-slate-500 mt-2">Cập nhật kết quả và đồng hành cùng con trong hành trình học tập.</p>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-sky-500 rounded-2xl p-6 text-white flex items-center gap-5">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
          <Users size={32}/>
        </div>
        <div>
          <p className="text-sm text-blue-100">Thông tin học sinh</p>
          <h2 className="text-xl font-bold mt-1">Nguyễn Văn Minh</h2>
          <p className="text-sm text-blue-100 mt-1">Lớp 10A1 · Năm học 2026–2027</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          ['Điểm trung bình', '8.5', Award],
          ['Lớp học', '05', BookOpen],
          ['Chuyên cần', '96%', CalendarDays],
          ['Cảnh báo', '02', AlertCircle],
        ].map(([label, value, Icon]: any) => (
          <div key={label} className="bg-white rounded-2xl border border-sky-100 p-5 shadow-sm">
            <Icon className="text-blue-600" size={24}/>
            <p className="text-sm text-slate-500 mt-4">{label}</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mt-1">{value}</h2>
          </div>
        ))}
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-sky-100 p-6">
          <h2 className="font-bold text-lg text-slate-800">Kết quả học tập</h2>
          <p className="text-sm text-slate-400 mt-1">Điểm số theo môn học (minh họa)</p>

          <div className="space-y-5 mt-6">
            {[
              ['Toán học', 9],
              ['Ngữ văn', 8],
              ['Tiếng Anh', 8.5],
              ['Công nghệ', 9.5],
              ['Vật lý', 7.5],
            ].map(([name, score]: any) => (
              <div key={name}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-semibold text-slate-700">{name}</span>
                  <span className="font-bold text-blue-600">{score}</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{width: `${score * 10}%`}}/>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 p-6">
          <h2 className="font-bold text-lg text-slate-800">Thông báo từ nhà trường</h2>

          <div className="space-y-5 mt-6">
            {[
              ['Cập nhật điểm kiểm tra', 'Điểm môn Toán đã được cập nhật.', 'Hôm nay'],
              ['Thông báo chuyên cần', 'Thông tin điểm danh của học sinh.', 'Hôm nay'],
              ['Lịch họp phụ huynh', 'Nhà trường có thông báo lịch họp mới.', 'Hôm qua'],
            ].map((item) => (
              <div key={item[0]} className="flex gap-3">
                <div className="w-10 h-10 shrink-0 bg-sky-50 rounded-xl flex items-center justify-center">
                  <Bell className="text-blue-600" size={19}/>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{item[0]}</h3>
                  <p className="text-xs text-slate-500 mt-1">{item[1]}</p>
                  <p className="text-xs text-slate-400 mt-1">{item[2]}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-sky-50 border border-sky-100 rounded-2xl p-6">
        <div className="flex gap-3">
          <TrendingUp className="text-blue-600" size={25}/>
          <div>
            <h3 className="font-bold text-blue-900">Đồng hành cùng con</h3>
            <p className="text-sm text-blue-700 mt-2">
              Theo dõi thường xuyên kết quả học tập và trao đổi với giáo viên để hỗ trợ con tốt hơn.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
