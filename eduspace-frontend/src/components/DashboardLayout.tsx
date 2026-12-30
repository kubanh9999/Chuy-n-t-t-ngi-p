import { ChevronDown, Plus } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { Link, Navigate, Outlet, useSearchParams } from "react-router-dom";
import { api, restore, useAuthStore } from "../store/authStore";
import {
  Bell,
  Bot,
  GraduationCap,
  LogOut,
  RefreshCw,
  Menu,
  Users,
  HeartHandshake,
  History,
} from "lucide-react";
import "./dashboard.css";
import { Messages } from "./Messages";
import { useInbox } from "./useInbox";

import { subjectsFor, gradeLabel, useDesk, type Data } from "./desk";
const menus = {
  ADMIN: ["Tài khoản", "Gia đình", "Nhật ký", "Lớp học", "Trường học"],
  TRAINING: ["Lớp học", "Học sinh", "Giáo viên", "Hồ sơ nhập học", "Lịch dạy"],
  ADMISSIONS: ["Tuyển sinh"],
  TEACHER: ["Lớp học", "Lịch dạy", "Điểm danh", "Tiến độ", "Tin nhắn"],
  STUDENT: ["Lớp học", "Chat với AI", "Tiến độ", "Thông báo", "Tin nhắn"],
  PARENT: ["Tiến độ", "Bảng điểm", "Thông báo"],
};
export default function DashboardLayout() {
  const { user, ready } = useAuthStore();
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [params, setParams] = useSearchParams();
  const inbox = useInbox(user,params.get("tab")==="messages");
  const [collapsed, setCollapsed] = useState(false);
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
  useEffect(() => {
    if (!user || !["ADMIN", "TRAINING", "ADMISSIONS"].includes(user.role)) return;
    let disposed = false;
    const sync = async () => {
      if (disposed || document.hidden) return;
      try {
        const updated = await api("summary");
        if (!disposed) setData(updated);
      } catch {
        // Giữ dữ liệu hiện tại nếu một lần đồng bộ tạm thời thất bại.
      }
    };
    const timer = setInterval(sync, 8000);
    return () => { disposed = true; clearInterval(timer); };
  }, [user]);
  const alerts = data?.["alerts-notifications"];
  const unread = alerts?.filter(a=>!a.is_read).length ?? 0;
  const latest = alerts?.at(-1)?.id ?? null;
  useEffect(()=>{
    if(user?.role!=="STUDENT" || !alerts || busy) return;
    let disposed=false, checking=false;
    async function check(){
      if(checking || document.hidden)return;
      checking=true;
      try{
        const status=await api("notifications/status");
        if(!disposed && (status.latest!==latest || status.unread!==unread)){
          const updated=await api("summary");
          if(!disposed)setData(updated);
        }
      } catch { /* Retry on the next tick or when the tab becomes visible. */ }
      finally {checking=false}
    }
    const timer=setInterval(check,15000);
    document.addEventListener("visibilitychange",check);
    return ()=>{disposed=true;clearInterval(timer);document.removeEventListener("visibilitychange",check)};
  },[user,alerts,latest,unread,busy]);
  async function run(op: string, body: unknown) {
    if (busy) return false;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await api("action/" + op, body);
      if (!["ask","read","read-all"].includes(op)) setNote(op==="announce"?"Đã gửi thông báo cho lớp.":op === "submit" ? "Đã nộp bài thành công." : "Đã lưu thay đổi.");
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
  if (!user) return <Navigate to={params.get("tab")==="chat"?"/login?next=chat":"/login"} replace />;
  const admin = user.role === "ADMIN";
  const icons = [Users, HeartHandshake, History, GraduationCap];
  const tabs = menus[user.role];
  const keys = user.role === "STUDENT" ? ["classes","chat","progress","notifications","messages"] : user.role === "TEACHER" ? ["classes","schedule","attendance","4","messages"] : tabs.map((_,i)=>String(i));
  const tab = tabs[keys.indexOf(params.get("tab") || "")] || tabs[0];
  const creating = params.get("create") === "1";
  const name = (id: string) =>
    data?.users.find((u) => u.id === id)?.full_name ||
    data?.classes.find((c) => c.id === id)?.name ||
    "—";
  return (
    <div
      className={
        admin ? "desk admin-shell" + (collapsed ? " minimized" : "") : "desk"
      }
    >
      <aside>
        <Link to="/" aria-label="EduSpace – Về trang chủ" className="desk-home flex items-center gap-2 text-xl font-bold">
          <GraduationCap />
          EduSpace
        </Link>
        {admin ? (
          <small className="admin-label">QUẢN LÝ HỆ THỐNG</small>
        ) : (
          <div className="my-6">
            {user.full_name}
            <small>{user.email}</small>
          </div>
        )}
        <nav>
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-current={t === tab}
              onClick={() => {
                setParams(i ? {tab: keys[i]} : {});
                setNote("");
                setError("");
              }}
            >
              {admin &&
                (() => {
                  const Icon = icons[i] ?? GraduationCap;
                  return <Icon size={17} />;
                })()}
              {t === "Chat với AI" && <Bot className="inline mr-2" size={18} />}
              {t}
              {t==="Tin nhắn" && inbox.unread>0 && <span className="ml-2 rounded-full bg-red-600 text-white px-2 text-xs">{inbox.unread}</span>}
              {t==="Thông báo" && unread>0 && <span className="ml-2 rounded-full bg-red-600 text-white px-2 text-xs" aria-live="polite">{unread}</span>}
            </button>
          ))}
        </nav>
        <button
          className="mt-6 flex gap-2 logout-button"
          onClick={() => api("logout", {}).catch((e) => setError(e.message))}
        >
          <LogOut size={18} />
          Đăng xuất
        </button>
      </aside>
      <main>
        {admin && (
          <div className="admin-bar">
            <button
              aria-label="Ẩn hoặc hiện menu"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              <Menu size={19} />
            </button>
            <span>Quản trị / {tab}</span>
            <b>{user.full_name}</b>
            <i>QT</i>
          </div>
        )}
        <header className="flex flex-wrap gap-2 justify-between items-center">
          <div>
            {!admin && <small>{data?.schools[0]?.name || "EduSpace"} / {user.role==="TRAINING"?"Phòng đào tạo":user.role==="ADMISSIONS"?"Tuyển sinh":user.role}</small>}
            <h1>{tab}</h1>
            {tab === "Nhật ký" && (
              <small>Theo dõi hoạt động của người dùng trong EduSpace</small>
            )}
          </div>
          <div className="flex items-center gap-2">
          {user.role==="STUDENT"&&<button className="relative" aria-label={"Thông báo, "+unread+" chưa đọc"} title="Thông báo" onClick={()=>{setNote("");setError("");setParams({tab:"notifications"})}}>
            <Bell size={18}/>
            {unread>0&&<span className="absolute -top-2 -right-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{unread}</span>}
          </button>}
          {data && user.role === "TRAINING" && tab === "Lớp học" && !params.has("class") && (
            <button
              type="button" disabled={busy}
              className="inline-flex items-center gap-2"
              aria-expanded={creating}
              aria-controls="create-class"
              onClick={() => setParams(creating ? {} : {create:"1"}, {replace:true})}
            >
              <Plus size={18} aria-hidden />
              Tạo lớp học
              <ChevronDown size={16} aria-hidden className={creating ? "rotate-180" : ""} />
            </button>
          )}
          <button onClick={()=>tab==="Tin nhắn"?inbox.reload():refresh()} aria-label="Tải lại">
            <RefreshCw size={16} />
            {admin && "Làm mới"}
          </button>
          </div>
        </header>
        {(error || note || (busy && tab !== "Chat với AI")) && (
          <p className={error ? "problem" : "notice"} role="status">
            {error || (busy ? "Đang xử lý…" : note)}
          </p>
        )}
        {data ? (
          <fieldset disabled={busy} key={tab}>
            {tab==="Tin nhắn" ? <Messages key={user.id} user={user} inbox={inbox}/> : <Outlet context={{ data, tab, run, name }} />}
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
            <small>{data.classes.filter(c=>c.id===a.class_room).map(gradeLabel)}</small>
          </h2>
          <p>
            Điểm trung bình{" "}
            <strong>
              {data.submissions.some(
                (s) =>
                  s.score != null && s.student === a.student &&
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

export function Materials({roomId,subject}: {roomId?:string;subject?:string}) {
  const { data, name } = useDesk();
  const materials = data["learning-materials"].filter(m=>(!roomId || m.class_room===roomId)&&(!subject||m.subject===subject));
  return (
    <>
      {!materials.length && (
        <section>Chưa có học liệu.</section>
      )}
      {materials.map((m) => (
        <section key={m.id} id={"item-"+m.id}>
          <small>{name(m.class_room)} · {m.subject}</small>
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
export function RoomSubject({roomId}: {roomId:string}) {
  const {data}=useDesk();
  const room=data.classes.find(c=>c.id===roomId);
  const [custom,setCustom]=useState(false);
  const picker=useRef<HTMLSelectElement>(null);
  useEffect(()=>{const form=picker.current?.form;function reset(){setCustom(false)}form?.addEventListener("reset",reset);return ()=>form?.removeEventListener("reset",reset)},[]);
  return <>
    <input type="hidden" name="room" value={roomId} />
    <select ref={picker} required aria-label="Môn học" name={custom?undefined:"subject"} disabled={!room} onChange={e=>setCustom(e.target.value==="__new")}>
      <option value="">Chọn môn học</option>
      {room&&subjectsFor(data,room).map(s=><option key={s} value={s}>{s}</option>)}
      <option value="__new">+ Thêm môn khác</option>
    </select>
    {custom&&<input name="subject" required maxLength={100} placeholder="Tên môn học mới" />}

  </>
}
