import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlarmClock, Bell, BookOpen, CalendarDays, ClipboardList, GraduationCap, Megaphone } from "lucide-react";
import { date, useDesk } from "../../components/desk";

const kinds: Record<string, [typeof Bell, string]> = {
  assignment: [ClipboardList, "Bài tập mới"],
  deadline: [AlarmClock, "Nhắc hạn nộp bài"],
  exam: [ClipboardList, "Lịch kiểm tra và thi"],
  material: [BookOpen, "Học liệu mới"],
  grade: [GraduationCap, "Kết quả bài làm"],
  class_update: [CalendarDays, "Cập nhật lớp học"],
  announcement: [Megaphone, "Lời nhắn từ giáo viên"],
};

export default function StudentNotifications() {
  const { data, name, run } = useDesk();
  const navigate = useNavigate();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const alerts = data["alerts-notifications"].slice().reverse();
  const unread = alerts.filter(a => !a.is_read);
  const rows = onlyUnread ? unread : alerts;

  return <section>
    <div className="flex flex-wrap items-center gap-2 pb-4">
      <button aria-pressed={!onlyUnread} onClick={() => setOnlyUnread(false)}>Tất cả</button>
      <button aria-pressed={onlyUnread} onClick={() => setOnlyUnread(true)}>Chưa đọc ({unread.length})</button>
      {!!unread.length && <button className="notice-link ml-auto" onClick={() => run("read-all", {})}>Đánh dấu tất cả đã đọc</button>}
    </div>
    {!rows.length && <p className="py-8 text-center">{onlyUnread ? "Bạn đã đọc hết thông báo." : "Chưa có thông báo từ lớp học."}</p>}
    {rows.map(a => {
      const [Icon, label] = kinds[a.alert_type] ?? [Bell, "Thông báo"];
      const material = a.alert_type === "material";
      const target = (material ? data["learning-materials"] : data.assignments)
        .find(t => t.id === a.target_id && t.class_room === a.class_room);
      async function open() {
        if (!a.is_read && !(await run("read", {id: a.id}))) return;
        const params = new URLSearchParams({class: a.class_room});
        if (target) {
          params.set("subject", target.subject);
          params.set("item", target.id);
          if (material) params.set("view", "materials");
          if (target.exam_kind) params.set("view", "exams");
        }
        navigate({search: "?" + params, hash: target ? "#item-" + target.id : ""});
      }
      return <article key={a.id} className={"flex gap-3 border-t border-slate-200 p-4 " + (a.is_read ? "" : "bg-blue-50")}>
        <Icon aria-hidden className={"mt-1 shrink-0 "+(a.alert_type==="deadline"?"text-amber-700":"text-blue-700")} size={21}/>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{label}</strong>
            {!a.is_read && <span className="rounded bg-blue-700 px-2 py-0.5 text-xs text-white">Mới</span>}
            <small className="ml-auto">{date(a.created_at)}</small>
          </div>
          <small>{name(a.class_room)}</small>
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{a.message}</p>
          <div className="mt-2 flex flex-wrap gap-4">
            {a.class_room && <button className="notice-link" onClick={open}>
              {!target ? "Xem lớp" : material ? "Xem học liệu" : a.alert_type === "grade" ? "Xem điểm" : target.exam_kind ? "Xem lịch thi" : "Xem bài tập"}
            </button>}
            {!a.is_read && <button className="notice-link" onClick={() => run("read", {id: a.id})}>Đánh dấu đã đọc</button>}
          </div>
        </div>
      </article>;
    })}
  </section>;
}
