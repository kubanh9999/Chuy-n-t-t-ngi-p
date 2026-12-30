import { SemesterFilter } from "../../components/Semester";
import {subjectsFor} from "../../components/desk";
import AuditLog from "./AuditLog";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Users,
  UserCheck,
  UserLock,
  GraduationCap,
  Link2,
  HeartHandshake,
  Search,
  Plus,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import { fields, levels, useDesk, type Data } from "../../components/desk";
import { useAuthStore } from "../../store/authStore";
import "./directory.css";

type Person = Data["users"][number];
const labels: Record<string, string> = {
  Training: "Phòng đào tạo",
  Admissions: "Tuyển sinh",
  Admin: "Quản trị viên",
  Teacher: "Giáo viên",
  Student: "Học sinh",
  Parent: "Phụ huynh",
};
const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d");
const size = 10;

export default function AdminDashboard() {
  const { tab, data, run } = useDesk();
  if (tab === "Tài khoản") return <Directory family={false}/>;
  if (tab === "Trường học") return <section>
    <h2>Danh sách trường</h2>
    <form onSubmit={async e=>{const form=e.currentTarget;if(await run("school",fields(e)))form.reset()}}>
      <input name="name" required placeholder="Tên trường" maxLength={150}/><button>Thêm trường</button>
    </form>
    {data.schools.map(s=><p key={s.id} className="py-3 border-b border-slate-100">{s.name} · {data.users.filter(u=>u.school===s.id).length} tài khoản</p>)}
    <p>Vào Tài khoản để cấp quyền Phòng đào tạo và Tuyển sinh cho từng trường.</p>
  </section>;
  if (tab === "Lớp học") return <SchoolClasses />;
  return tab === "Nhật ký" ? (
    <AuditLog />
  ) : (
    <Directory key={tab} family={tab === "Gia đình"} />
  );
}

function BulkAccounts(){
 const {run}=useDesk(); const [message,setMessage]=useState('');
 return <section className="bulk-admin-accounts"><h2>Thêm tài khoản hàng loạt</h2><form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;const file=(f.elements.namedItem('file') as HTMLInputElement).files?.[0];if(!file)return;const body=new FormData();body.append('file',file);body.append('role_name',(f.elements.namedItem('role_name') as HTMLSelectElement).value);body.append('password',(f.elements.namedItem('password') as HTMLInputElement).value||'EduSpace@2026');if(await run('user-bulk',body)){setMessage('Đã nhập danh sách tài khoản.');f.reset()}}}><label>Vai trò<select name="role_name" defaultValue="Teacher"><option value="Teacher">Giáo viên</option><option value="Student">Học sinh</option><option value="Parent">Phụ huynh</option><option value="Training">Phòng đào tạo</option><option value="Admissions">Tuyển sinh</option></select></label><label>Mật khẩu chung<input name="password" type="password" minLength={8} placeholder="Mặc định EduSpace@2026"/></label><label className="bulk-file-label">Chọn file danh sách<input name="file" type="file" accept=".xlsx,.pdf,.csv,.txt,application/pdf" required/></label><button type="submit">Thêm tài khoản</button></form><small>Mỗi dòng hoặc ô trong file cần có email. Tên sẽ lấy từ phần trước @ nếu file không có cột họ tên.</small>{message&&<p className="notice-success">{message}</p>}</section>;
}

function Directory({ family }: { family: boolean }) {
  const { data, run } = useDesk();
  const me = useAuthStore((s) => s.user);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [asc, setAsc] = useState(false);
  const [editor, setEditor] = useState<Person | "new" | null>(null);
  const editing = editor && editor !== "new" ? editor : null;
  const users = new Map(data.users.map((u) => [u.id, u]));
  const roles = new Map(data.roles.map((r) => [r.id, r.name]));
  const links = data["parent-student-links"];
  const active = data.users.filter((u) => u.is_active).length;
  const stats = family
    ? [
        { title: "Liên kết gia đình", value: links.length, Icon: Link2 },
        {
          title: "Phụ huynh đã liên kết",
          value: new Set(links.map((l) => l.parent)).size,
          Icon: HeartHandshake,
        },
        {
          title: "Học sinh đã liên kết",
          value: new Set(links.map((l) => l.student)).size,
          Icon: GraduationCap,
        },
      ]
    : [
        { title: "Tổng tài khoản", value: data.users.length, Icon: Users },
        { title: "Đang hoạt động", value: active, Icon: UserCheck },
        { title: "Đã khóa", value: data.users.length - active, Icon: UserLock },
      ];
  const [parentQuery, setParentQuery] = useState("");
  const parentTerm = normalize(parentQuery.trim());
  const person = (u?: Person) => {
    if (!u) return "—";
    const parts = u.full_name.trim().split(/\s+/);
    return (
      <div className="audit-person">
        <span data-role={roles.get(u.role)} aria-hidden>
          {(
            parts[0].charAt(0) +
            (parts.length > 1 ? parts.at(-1)?.charAt(0) : "")
          ).toUpperCase()}
        </span>
        <div>
          {u.full_name}
          <small>Mã {u.education_code || "Chưa cấp"}</small>
          <small>{u.email}</small>
          <small>{data.schools.find(s=>s.id===u.school)?.name}</small>
        </div>
      </div>
    );
  };
  const term = normalize(query.trim());
  const matches = (u?: Person) =>
    u && normalize(u.full_name + " " + u.email).includes(term);
  const rows = (family ? links : data.users)
    .filter((r) =>
      family
        ? (filter ? r.parent === filter : !parentTerm || normalize([users.get(r.parent)?.full_name, users.get(r.parent)?.email].join(" ")).includes(parentTerm)) &&
          (matches(users.get(r.parent)) || matches(users.get(r.student)))
        : matches(r) &&
          (!filter || r.role === filter) &&
          (!status || String(r.is_active) === status),
    )
    .sort(
      (a, b) =>
        (asc ? 1 : -1) * (Date.parse(a.created_at) - Date.parse(b.created_at)),
    );
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const reset = () => {
    setQuery("");
    setFilter("");
    setParentQuery("");
    setStatus("");
    setPage(1);
  };
  const add = family ? "Thêm liên kết" : "Thêm tài khoản";
  const title = family ? "Danh sách liên kết" : "Danh sách tài khoản";
  const columns = family
    ? ["Phụ huynh", "Học sinh"]
    : ["Người dùng", "Vai trò", "Trạng thái"];
  return (
    <>
      <div className="audit-overview">
        <h2>{family ? "Tổng quan gia đình" : "Tổng quan tài khoản"}</h2>
        <div>
          {stats.map(({ title, value, Icon }) => (
            <div key={title}>
              <Icon size={42} />
              <div>
                {title}
                <b>{value}</b>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="audit directory">
        <div className="directory-heading">
          <h2>{title}</h2>
          <button className="view-event" onClick={() => setEditor(editor === "new" ? null : "new")}>
            <Plus size={15} />
            {add}
          </button>
        </div>
        {editor && (
          !family ? <div className="account-create-options"><button type="button" className="modal-close" aria-label="Đóng" onClick={() => setEditor(null)}>×</button><div className="account-option"><h3>Tạo tài khoản thủ công</h3>
          <form
            key={editing?.id || "new"}
            className="directory-editor"
            onSubmit={async (e) => {
              const values = fields(e);
              if (
                await run(family ? "link" : editing ? "edit-user" : "user", {
                  ...values,
                  id: editing?.id,
                })
              ) {
                setEditor(null);
                if (!editing) {
                  reset();
                  setAsc(false);
                }
              }
            }}
          >
            <b>{editing ? "Chỉnh sửa tài khoản" : add}</b>
            {family ? (
              <>
                <PersonPicker
                  name="parent"
                  label="Phụ huynh"
                  people={data.users.filter(
                    (u) => roles.get(u.role) === "Parent",
                  )}
                />
                <PersonPicker
                  name="student"
                  label="Học sinh"
                  people={data.users.filter(
                    (u) => roles.get(u.role) === "Student",
                  )}
                />
              </>
            ) : (
              <>
                <label>
                  Họ tên
                  <input
                    name="name"
                    maxLength={120}
                    defaultValue={editing?.full_name}
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    name="email"
                    maxLength={150}
                    type="email"
                    defaultValue={editing?.email}
                    required
                  />
                </label>
                <label>
                  Trường học
                  <select name="school" required disabled={!!editing} defaultValue={editing?.school || ""}>
                    <option value="">Chọn trường</option>
                    {data.schools.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
                <label>
                  Vai trò
                  <select name="role" defaultValue={editing?.role} required>
                    <option value="">Chọn vai trò</option>
                    {data.roles.filter(r=>r.name!=="Student" || r.id===editing?.role).map((r) => (
                      <option value={r.id} key={r.id}>
                        {labels[r.name] || r.name}
                      </option>
                    ))}
                  </select>
                </label>
                {editing && roles.get(editing.role)==="Student" && <label>Khối học sinh<input type="number" min={1} max={12} name="grade" defaultValue={editing.grade??""}/></label>}
                <label>
                  {editing ? "Mật khẩu mới (tùy chọn)" : "Mật khẩu"}
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Từ 8 ký tự"
                    minLength={8}
                    maxLength={128}
                    required={!editing}
                  />
                </label>
              </>
            )}
            <div>
              <button type="button" onClick={() => setEditor(null)}>
                Hủy
              </button>
              <button className="view-event">
                {editing ? "Lưu thay đổi" : add}
              </button>
            </div>
          </form></div><div className="account-option"><BulkAccounts/></div></div> : <form
            key={editing?.id || "new"}
            className="directory-editor"
            onSubmit={async (e) => {
              const values = fields(e);
              if (await run(family ? "link" : "edit-user", {...values,id:editing?.id})) setEditor(null);
            }}
          >
            <input name="name" defaultValue={editing?.full_name} required placeholder="Họ và tên"/><input name="email" type="email" defaultValue={editing?.email} required placeholder="Email"/><button>Lưu thay đổi</button>
          </form>
        )}
        <div className="audit-tools">
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label="Tìm theo tên hoặc email"
              placeholder="Tìm theo tên hoặc email…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          {family ? (
            <PersonPicker name="parent-filter" label="Tất cả phụ huynh"
              people={data.users.filter(u=>roles.get(u.role)==="Parent")}
              search={{text: parentQuery, id: filter, change: (text,id)=>{
                setParentQuery(text);
                setFilter(id);
                setPage(1);
              }}}
            />
          ) : (
          <select
            aria-label="Lọc vai trò"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              Tất cả vai trò
            </option>
            {data.roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {labels[r.name] || r.name}
                  </option>
                ))}
          </select>)}
          {!family && (
            <select
              aria-label="Lọc trạng thái"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khóa</option>
            </select>
          )}
          {(query || filter || status || parentQuery) && (
            <button onClick={reset}>Xóa lọc</button>
          )}
        </div>
        <div
          className="audit-scroll"
          role="region"
          aria-label={title}
          tabIndex={0}
        >
          <table aria-label={title}>
            <thead>
              <tr>
                <th>STT</th>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
                <th aria-sort={asc ? "ascending" : "descending"}>
                  <button
                    onClick={() => {
                      setAsc(!asc);
                      setPage(1);
                    }}
                  >
                    {family ? "Ngày liên kết" : "Ngày tạo"}
                    {asc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                  </button>
                </th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(start, start + size).map((r, i) => {
                const role = roles.get(r.role) || "";
                const parent = users.get(r.parent),
                  student = users.get(r.student);
                const toggle = r.is_active ? "Khóa" : "Mở khóa";
                return (
                  <tr key={r.id}>
                    <td>{start + i + 1}</td>
                    {family ? (
                      <>
                        <td>{person(parent)}</td>
                        <td>{person(student)}</td>
                      </>
                    ) : (
                      <>
                        <td>{person(r)}</td>
                        <td>{labels[role] || role}</td>
                        <td>
                          <span
                            className={
                              r.is_active
                                ? "audit-event login"
                                : "audit-event locked"
                            }
                          >
                            {r.is_active ? "Đang hoạt động" : "Đã khóa"}
                          </span>
                        </td>
                      </>
                    )}
                    <td>
                      <time dateTime={r.created_at}>
                        {new Date(r.created_at).toLocaleDateString("vi-VN")}
                      </time>
                    </td>
                    <td>
                      {family ? (
                        <button
                          className="remove"
                          onClick={() =>
                            confirm(
                              "Gỡ liên kết giữa " +
                                parent?.full_name +
                                " và " +
                                student?.full_name +
                                "?",
                            ) && run("unlink", { id: r.id })
                          }
                        >
                          Gỡ liên kết
                        </button>
                      ) : (
                        <>
                          <button
                            className="view-event"
                            onClick={() => {
                              setEditor(r);
                              document
                                .querySelector(".directory-heading")
                                ?.scrollIntoView({ block: "start" });
                            }}
                          >
                            Sửa
                          </button>
                          {me?.id !== r.id && (
                            <button
                              className={r.is_active ? "remove" : "unlock"}
                              onClick={() =>
                                confirm(
                                  toggle + " tài khoản " + r.email + "?",
                                ) && run("toggle", { id: r.id })
                              }
                            >
                              {toggle}
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="audit-empty">
            {query || filter || status || parentQuery
              ? "Không tìm thấy kết quả phù hợp."
              : family
                ? "Chưa có liên kết gia đình."
                : "Chưa có tài khoản."}
          </div>
        )}
        <footer>
          <span aria-live="polite">
            {rows.length ? start + 1 : 0}–{Math.min(start + size, rows.length)}{" "}
            trong {rows.length} {family ? "liên kết" : "tài khoản"}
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
    </>
  );
}

function PersonPicker({
  name,
  label,
  people,
  search,
}: {
  name: string;
  label: string;
  people: Person[];
  search?: {text:string; id:string; change:(text:string,id:string)=>void};
}) {
  const [localText, setText] = useState("");
  const [localId, setId] = useState("");
  const text = search?.text ?? localText;
  const id = search?.id ?? localId;
  function update(value:string, key:string){
    if(search) return search.change(value,key);
    setText(value);
    setId(key);
  }
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const selected = people.find((p) => p.id === id);
  const term = selected ? "" : normalize(text.trim());
  const results = people.filter((p) =>
    normalize(p.full_name + " " + p.email).includes(term),
  );
  const matches = results.slice(0, 30);
  const list = name + "-results";
  function choose(p: Person) {
    update(p.full_name + " · " + p.email,p.id);
    setOpen(false);
  }
  return (
    <span className="person-picker">
      {!search && <label htmlFor={name + "-search"}>{label}</label>}
      <input type="hidden" name={name} value={selected?.id || ""} />
      <Search size={16} aria-hidden />
      <input
        id={name + "-search"}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={list}
        aria-activedescendant={
          open && matches[index] ? list + index : undefined
        }
        aria-label={label}
        required={!search}
        pattern={selected || search ? undefined : "^$"}
        placeholder={search && !open ? label : "Tìm theo tên hoặc email…"}
        value={text}
        onFocus={(e) => {
          e.target.select();
          setOpen(true);
          setIndex(0);
        }}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          update(e.target.value,"");
          setOpen(true);
          setIndex(0);
          document.getElementById(list)?.scrollTo?.(0, 0);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
          }
          if (e.key === "Enter" && open) {
            e.preventDefault();
            if (matches[index]) choose(matches[index]);
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const next = Math.max(
              0,
              Math.min(
                matches.length - 1,
                open ? index + (e.key === "ArrowDown" ? 1 : -1) : 0,
              ),
            );
            setOpen(true);
            setIndex(next);
            requestAnimationFrame(() =>
              document
                .getElementById(list + next)
                ?.scrollIntoView?.({ block: "nearest" }),
            );
          }
        }}
      />
      <ul id={list} role="listbox" aria-label={label} hidden={!open}>
        {search && open && <li role="option" aria-selected={!text} onMouseDown={e=>e.preventDefault()} onClick={()=>{update("","");setOpen(false)}}>{label}</li>}
        {open &&
          matches.map((p, i) => (
            <li
              key={p.id}
              id={list + i}
              role="option"
              aria-selected={id === p.id}
              className={i === index ? "highlight" : ""}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
            >
              {p.full_name}
              <small>{p.email}</small>
            </li>
          ))}
        {results.length > matches.length && (
          <li role="presentation">
            Đang hiện 30 / {results.length} kết quả. Nhập thêm để thu hẹp danh
            sách.
          </li>
        )}
        {!matches.length && (
          <li role="presentation">Không tìm thấy tài khoản phù hợp.</li>
        )}
      </ul>
      {!search && !open && text && !selected && (
        <small role="alert">Chọn một tài khoản từ danh sách.</small>
      )}
    </span>
  );
}

function SchoolClasses(){
 const {data,name}=useDesk()
 const [semester,setSemester]=useState("")
 const [level,setLevel]=useState("")
 const [grade,setGrade]=useState("")
 const [query,setQuery]=useState("")
 const rooms=data.classes.filter(c=>(!semester||String(c.semester)===semester)&&(!level||level===c.school_level)&&(!grade||String(c.grade)===grade)&&normalize([c.name,c.subject,name(c.teacher)].join(" ")).includes(normalize(query.trim())))
 return <>
 <div className="audit-overview"><h2>Lớp học theo cấp</h2><div>{levels.map(l=><div key={l.name}><GraduationCap size={42}/><div>{l.name} · Khối {l.grades[0]}–{l.grades.at(-1)}<b>{data.classes.filter(c=>c.school_level===l.name).length}</b></div></div>)}</div></div>
 <div className="audit">
 <h2>Danh sách lớp học ({rooms.length})</h2>
 <div className="audit-tools">
 <label><Search size={17}/><input type="search" aria-label="Tìm lớp" placeholder="Tên lớp, môn học, giáo viên…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <SemesterFilter value={semester} change={setSemester}/>
 <select aria-label="Cấp học" value={level} onChange={e=>{setLevel(e.target.value);setGrade("")}}>
 <option value="">Tất cả cấp học</option>{levels.map(l=><option key={l.name}>{l.name}</option>)}<option>Chưa phân khối</option></select>
 <select aria-label="Khối lớp" value={grade} disabled={level==="Chưa phân khối"} onChange={e=>setGrade(e.target.value)}>
 <option value="">Tất cả khối</option>{levels.filter(l=>!level||l.name===level).flatMap(l=>l.grades).map(g=><option key={g} value={g}>Khối {g}</option>)}</select>
 </div>
 <div className="audit-scroll"><table aria-label="Danh sách lớp học"><thead><tr>{["STT","Lớp học","Cấp học","Khối","Môn học","Giáo viên","Sĩ số"].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{rooms.map((c,i)=><tr key={c.id}><td>{i+1}</td><td>{c.name}<small>{c.semester_label||"Chưa xếp học kỳ"}</small></td><td><span className="audit-event">{c.school_level}</span></td><td>{c.grade??"—"}</td><td>{subjectsFor(data,c).join(", ")}</td><td>{name(c.teacher)}</td><td>{data["class-enrollments"].filter(e=>e.class_room===c.id&&e.status==="active").length}</td></tr>)}</tbody></table></div>
 {!rooms.length&&<div className="audit-empty">Chưa có lớp học phù hợp.</div>}
 </div></>
}
