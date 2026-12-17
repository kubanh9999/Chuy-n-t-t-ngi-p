
import {
  Users, GraduationCap, BookOpen, School,
  TrendingUp, UserPlus, ShieldCheck,
  Activity, FileText, ArrowUpRight
} from 'lucide-react';

const stats = [
  { title: 'Tổng người dùng', value: '1,250', icon: Users, color: 'blue', percent: '+12.5%' },
  { title: 'Giáo viên', value: '85', icon: GraduationCap, color: 'emerald', percent: '+8.2%' },
  { title: 'Học sinh', value: '1,120', icon: Users, color: 'violet', percent: '+15.3%' },
  { title: 'Lớp học', value: '45', icon: School, color: 'amber', percent: '+5.4%' },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-7">

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <p className="text-sm text-blue-600 font-semibold">ADMINISTRATOR</p>
          <h1 className="text-2xl font-extrabold text-slate-800 mt-1">
            Tổng quan hệ thống
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Chào mừng bạn đến với trung tâm quản trị EduSpace.
          </p>
        </div>

        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-semibold text-sm">
          <UserPlus size={18} />
          Thêm người dùng
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="bg-white border border-sky-100 rounded-2xl p-5 shadow-sm">
              <div className="flex justify-between">
                <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center">
                  <Icon className="text-blue-600" size={23} />
                </div>
                <span className="text-xs text-emerald-600 font-bold flex items-center">
                  <TrendingUp size={14} /> {item.percent}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-5">{item.title}</p>
              <h2 className="text-3xl font-extrabold text-slate-800 mt-1">{item.value}</h2>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <div className="xl:col-span-2 bg-white rounded-2xl border border-sky-100 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="font-bold text-slate-800 text-lg">Tổng quan người dùng</h2>
              <p className="text-sm text-slate-400 mt-1">Thống kê phân bổ tài khoản</p>
            </div>
            <Activity className="text-blue-600" />
          </div>

          <div className="space-y-6">
            {[
              { name: 'Học sinh', value: 89, count: '1,120', color: 'bg-blue-500' },
              { name: 'Giáo viên', value: 7, count: '85', color: 'bg-emerald-500' },
              { name: 'Phụ huynh', value: 4, count: '45', color: 'bg-amber-400' },
            ].map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-semibold text-slate-700">{item.name}</span>
                  <span className="text-slate-500">{item.count} ({item.value}%)</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`${item.color} h-full rounded-full`} style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="p-4 bg-sky-50 rounded-xl">
              <p className="text-sm text-slate-500">Tài khoản hoạt động</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">1,210</p>
            </div>
            <div className="p-4 bg-amber-50 rounded-xl">
              <p className="text-sm text-slate-500">Chờ xác nhận</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">12</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 p-6 shadow-sm">
          <h2 className="font-bold text-slate-800 text-lg">Hoạt động gần đây</h2>
          <p className="text-sm text-slate-400 mt-1 mb-6">Lịch sử hệ thống</p>

          {[
            ['Tạo tài khoản giáo viên', 'Nguyễn Văn A', '10 phút trước'],
            ['Thêm lớp học mới', 'Lớp 10A1', '30 phút trước'],
            ['Cập nhật phân quyền', 'Tài khoản giáo viên', '1 giờ trước'],
            ['Đăng nhập hệ thống', 'Quản trị viên', '2 giờ trước'],
          ].map((item, i) => (
            <div key={i} className="flex gap-3 mb-5">
              <div className="w-9 h-9 shrink-0 bg-blue-50 rounded-xl flex items-center justify-center">
                <FileText size={17} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">{item[0]}</p>
                <p className="text-xs text-slate-500 mt-1">{item[1]}</p>
                <p className="text-xs text-slate-400 mt-1">{item[2]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-sky-500 rounded-2xl p-6 text-white flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">Quản lý hệ sinh thái EduSpace</h3>
          <p className="text-sm text-blue-100 mt-2">Quản lý người dùng, vai trò và các hoạt động toàn hệ thống.</p>
        </div>
        <ShieldCheck size={45} className="hidden sm:block opacity-80" />
      </div>

    </div>
  );
}
