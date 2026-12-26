import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { api, restore, useAuthStore } from "../store/authStore";
import { GraduationCap, LogOut, RefreshCw } from "lucide-react";
import "./dashboard.css";

import { useDesk, type Data } from "./desk";
const menus = {
  ADMIN: ["Tài khoản", "Gia đình", "Nhật ký"],
  TEACHER: ["Lớp học", "Học liệu", "Bài tập", "Chấm bài", "Tiến độ"],
  STUDENT: ["Lớp học", "Học liệu", "Bài tập", "Gia sư", "Tiến độ"],
  PARENT: ["Tiến độ", "Bảng điểm", "Thông báo"],
};
export default function DashboardLayout() {
  const { user, ready } = useAuthStore();
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  async function refresh() {
    setError("");
    try {
      setData(await api("summary"));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    if (!ready) restore().catch((e) => setError(e.message));
    else if (user)
      void api("summary")
        .then(setData)
        .catch((e) => setError(e.message));
  }, [ready, user]);
  async function run(op: string, body: unknown) {
    if (busy) return false;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await api("action/" + op, body);
      setNote("Đã lưu thay đổi.");
      await refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <div className="p-8">
        {error || "Đang kiểm tra phiên…"}{" "}
        {error && <button onClick={() => location.reload()}>Thử lại</button>}
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  const tabs = menus[user.role];
  const tab = tabs[index] || tabs[0];
  const name = (id: string) =>
    data?.users.find((u) => u.id === id)?.full_name ||
    data?.classes.find((c) => c.id === id)?.name ||
    "—";
  return (
    <div className="desk">
      <aside>
        <b className="flex items-center gap-2 text-xl">
          <GraduationCap />
          EduSpace
        </b>
        <div className="my-6">
          {user.full_name}
          <small>{user.email}</small>
        </div>
        <nav>
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-current={t === tab}
              onClick={() => {
                setIndex(i);
                setNote("");
                setError("");
              }}
            >
              {t}
            </button>
          ))}
        </nav>
        <button
          className="mt-6 flex gap-2"
          onClick={() => api("logout", {}).catch((e) => setError(e.message))}
        >
          <LogOut size={18} />
          Đăng xuất
        </button>
      </aside>
      <main>
        <header className="flex justify-between items-center">
          <div>
            <small>EDUSPACE / {user.role}</small>
            <h1>{tab}</h1>
          </div>
          <button onClick={refresh} aria-label="Tải lại">
            <RefreshCw size={18} />
          </button>
        </header>
        {(error || note || busy) && (
          <p className={error ? "problem" : "notice"} role="status">
            {error || (busy ? "Đang xử lý…" : note)}
          </p>
        )}
        {data ? (
          <fieldset disabled={busy} key={tab}>
            <Outlet context={{ data, tab, run, name }} />
          </fieldset>
        ) : (
          !error && "Đang tải…"
        )}
      </main>
    </div>
  );
}

export function Progress() {
  const { data, name } = useDesk();
  return (
    <>
      {!data["learning-analytics"].length && (
        <section>Chưa có thống kê học tập.</section>
      )}
      {data["learning-analytics"].map((a) => (
        <section key={a.id}>
          <h2>
            {name(a.student)} · {name(a.class_room)}
          </h2>
          <p>
            Điểm trung bình{" "}
            <strong>
              {data.submissions.some(
                (s) =>
                  s.student === a.student &&
                  data.assignments.some(
                    (q) =>
                      q.id === s.assignment && q.class_room === a.class_room,
                  ),
              )
                ? a.avg_score
                : "Chưa có điểm"}
            </strong>{" "}
            · Đã nộp {a.submission_rate}%
          </p>
          <progress max="100" value={a.submission_rate} />
          {a.risk_level === "high" && (
            <p className="problem">Cần hỗ trợ học tập</p>
          )}
        </section>
      ))}
    </>
  );
}

export function Materials() {
  const { data, name } = useDesk();
  return (
    <>
      {!data["learning-materials"].length && (
        <section>Chưa có học liệu.</section>
      )}
      {data["learning-materials"].map((m) => (
        <section key={m.id}>
          <small>{name(m.class_room)}</small>
          <h2>{m.title}</h2>
          {m.file_url.startsWith("/api/download/") ? (
            <a href={m.file_url}>Tải tài liệu ↓</a>
          ) : (
            "Học liệu mẫu · chỉ có trích đoạn"
          )}
        </section>
      ))}
    </>
  );
}
export function Rooms() {
  const { data } = useDesk();
  return (
    <select name="room" required>
      <option value="">Chọn lớp</option>
      {data.classes.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
