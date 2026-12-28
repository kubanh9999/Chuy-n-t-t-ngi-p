import { useRef } from "react";
import { Users, ClipboardList, X } from "lucide-react";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Activity,
  Search,
  SearchX,
} from "lucide-react";
import { useDesk } from "../../components/desk";
import "./audit.css";

const actions: Record<string, string> = {
  LOGIN: "Đăng nhập",
  RESET_PASSWORD: "Đặt lại mật khẩu",
  SEED_INITIAL_DATA: "Khởi tạo dữ liệu",
  user: "Tạo tài khoản",
  "edit-user": "Sửa tài khoản",
  toggle: "Đổi trạng thái",
  link: "Liên kết",
  unlink: "Gỡ liên kết",
  class: "Tạo lớp",
  "edit-class": "Sửa lớp",
  "delete-class": "Xóa lớp",
  remove: "Xóa khỏi lớp",
  restore: "Khôi phục",
  join: "Tham gia lớp",
  attendance:"Điểm danh",
  exam:"Soạn đề kiểm tra / thi",
  "publish-exam":"Giao đề kiểm tra / thi",
  period:"Xếp tiết dạy",
  "cancel-period":"Hủy tiết dạy",
  announce:"Gửi thông báo lớp",
  "read-all":"Đọc tất cả thông báo",
  essay:"Giao bài tự luận",
  quiz: "Giao bài",
  generate: "Sinh đề AI",
  upload: "Tải lên",
  submit: "Nộp bài",
  grade: "Chấm điểm",
  ask: "Hỏi gia sư",
  feedback: "Nhận xét AI",
  read: "Đọc thông báo",
};
const objects: Record<string, string> = {
  User: "Tài khoản",
  Classroom: "Lớp học",
  classroom: "Lớp học",
  ClassEnrollment: "Thành viên lớp",
  Assignment: "Bài tập",
  Submission: "Bài nộp",
  LearningMaterial: "Học liệu",
  ParentStudentLink: "Gia đình",
  AIChatMessage: "Hội thoại",
  AlertNotification: "Thông báo",
};
const roles: Record<string, string> = {
  Admin: "Quản trị viên",
  Teacher: "Giáo viên",
  Student: "Học sinh",
  Parent: "Phụ huynh",
};
const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
const size = 10;

export default function AuditLog() {
  const { data } = useDesk();
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");
  const [day, setDay] = useState("");
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1);
  const users = new Map(data.users.map((u) => [u.id, u]));
  const logs = data["audit-logs"];
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<(typeof logs)[number]>();
  const stats = [
    { title: "Tổng hoạt động", count: logs.length, Icon: ClipboardList },
    {
      title: "Lượt đăng nhập",
      count: logs.filter((l) => l.action === "LOGIN").length,
      Icon: LogIn,
    },
    {
      title: "Người dùng có hoạt động",
      count: new Set(logs.map((l) => l.user).filter(Boolean)).size,
      Icon: Users,
    },
  ];
  const term = normalize(query.trim());
  const rows = logs
    .filter((row) => {
      const user = users.get(row.user);
      return (
        (!action || row.action === action) &&
        (!day ||
          new Date(row.created_at).toLocaleDateString("sv-SE") === day) &&
        normalize(
          [
            user?.full_name,
            user?.email,
            actions[row.action],
            row.action,
            objects[row.resource_type],
            row.resource_type,
          ].join(" "),
        ).includes(term)
      );
    })
    .sort(
      (a, b) =>
        (asc ? 1 : -1) * (Date.parse(a.created_at) - Date.parse(b.created_at)),
    );
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const filtered = !!(query || action || day);
  return (
    <>
      <div className="audit-overview">
        <h2>Tổng quan hệ thống</h2>
        <div>
          {stats.map(({ Icon, title, count }) => (
            <div key={title}>
              <Icon size={42} />
              <div>
                {title}
                <b>{count.toLocaleString("vi-VN")}</b>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="audit">
        <h2>Lịch sử hoạt động</h2>
        <div className="audit-tools">
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label="Tìm nhật ký"
              placeholder="Tìm tên, email, hoạt động…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            aria-label="Lọc hoạt động"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả hoạt động</option>
            {[...new Set(logs.map((l) => l.action))].map((a) => (
              <option key={a} value={a}>
                {actions[a] || a}
              </option>
            ))}
          </select>
          <input
            aria-label="Lọc theo ngày"
            type="date"
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setPage(1);
            }}
          />
          {filtered && (
            <button
              onClick={() => {
                setQuery("");
                setDay("");
                setAction("");
                setPage(1);
              }}
            >
              Xóa lọc
            </button>
          )}
        </div>
        <div
          className="audit-scroll"
          role="region"
          aria-label="Bảng nhật ký"
          tabIndex={0}
        >
          <table aria-label="Nhật ký hoạt động">
            <thead>
              <tr>
                <th>STT</th>
                <th>Người thực hiện</th>
                <th>Vai trò</th>
                <th>Hoạt động</th>
                <th>Đối tượng</th>
                <th aria-sort={asc ? "ascending" : "descending"}>
                  <button
                    onClick={() => {
                      setAsc(!asc);
                      setPage(1);
                    }}
                  >
                    Thời gian{" "}
                    {asc ? <ArrowUp size={15} /> : <ArrowDown size={15} />}
                  </button>
                </th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(start, start + size).map((row, index) => {
                const u = users.get(row.user);
                const role =
                  data.roles.find((r) => r.id === u?.role)?.name || "";
                const name = u?.full_name || "Hệ thống";
                const parts = name.trim().split(/\s+/);
                const initials = (
                  parts.length > 1
                    ? parts[0][0] + parts[parts.length - 1][0]
                    : name[0]
                ).toUpperCase();
                const time = new Date(row.created_at);
                const login = row.action === "LOGIN";
                return (
                  <tr key={row.id}>
                    <td>{start + index + 1}</td>
                    <td>
                      <div className="audit-person">
                        <span data-role={role} aria-hidden>
                          {initials}
                        </span>
                        <div>
                          {name}
                          <small>{u?.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{roles[role] || role || "—"}</td>
                    <td>
                      <span
                        className={login ? "audit-event login" : "audit-event"}
                      >
                        {login ? <LogIn size={14} /> : <Activity size={14} />}
                        {actions[row.action] || row.action}
                      </span>
                    </td>
                    <td>{objects[row.resource_type] || row.resource_type}</td>
                    <td>
                      <time dateTime={row.created_at}>
                        {time.toLocaleTimeString("vi-VN")}
                        <small>{time.toLocaleDateString("vi-VN")}</small>
                      </time>
                    </td>
                    <td>
                      <button
                        className="view-event"
                        onClick={() => {
                          setDetail(row);
                          dialog.current?.showModal();
                        }}
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="audit-empty">
            <SearchX size={28} />
            {filtered
              ? "Không tìm thấy hoạt động phù hợp."
              : "Chưa có hoạt động."}
          </div>
        )}
        <footer>
          <span aria-live="polite">
            {rows.length ? start + 1 : 0}–{Math.min(start + size, rows.length)}{" "}
            trong {rows.length} hoạt động
          </span>
          <button
            aria-label="Trang trước"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <b>
            {current} / {pages}
          </b>
          <button
            aria-label="Trang sau"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </footer>
      </div>
      <dialog
        className="event-info"
        ref={dialog}
        aria-label="Chi tiết hoạt động"
      >
        <button aria-label="Đóng" onClick={() => dialog.current?.close()}>
          <X size={16} />
        </button>
        <h2>Chi tiết hoạt động</h2>
        {detail && (
          <dl>
            <dt>Người thực hiện</dt>
            <dd>
              {users.get(detail.user)?.full_name || "Hệ thống"} ·{" "}
              {users.get(detail.user)?.email}
            </dd>
            <dt>Thời gian</dt>
            <dd>{new Date(detail.created_at).toLocaleString("vi-VN")}</dd>
            <dt>Hoạt động</dt>
            <dd>
              {actions[detail.action] || detail.action} ({detail.action})
            </dd>
            <dt>Đối tượng</dt>
            <dd>
              {objects[detail.resource_type] || detail.resource_type} ·{" "}
              {detail.resource_id || "—"}
            </dd>
            <dt>Mã nhật ký</dt>
            <dd>{detail.id}</dd>
          </dl>
        )}
      </dialog>
    </>
  );
}
