import {useState} from "react";
import {useSearchParams} from "react-router-dom";
import {fields,gradeLabel,levels,useDesk} from "../components/desk";
import {SemesterFields,SemesterFilter} from "../components/Semester";
import TeachingSchedule from "./Teacher/TeachingSchedule";

export default function Office({admissions=false}:{admissions?:boolean}){
  const {tab,data,run}=useDesk();
  const [query,search]=useState("");
  if(tab==="Lịch dạy")return <TeachingSchedule manage/>;
  if(tab==="Lớp học")return <Classes/>;
  if(tab==="Học sinh")return <StudentRoster/>;
  if(tab==="Giáo viên")return <TeacherRoster/>;
  if(admissions)return <AdmissionsConsole/>;
  const rows=data.applications.filter(a=>(admissions || !a.student_id) && (a.full_name+" "+a.email+" "+a.phone).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    {admissions && <section>
      <h2>Tiếp nhận hồ sơ</h2>
      <form onSubmit={async e=>{
        const form=e.currentTarget;
        if(await run("application",fields(e))){form.reset();search("")}
      }}>
        <input name="name" required maxLength={120} placeholder="Họ tên học sinh"/>
        <input name="email" required type="email" placeholder="Email đăng nhập"/>
        <input name="phone" required type="tel" maxLength={30} placeholder="Số điện thoại liên hệ"/>
        <select name="grade" required defaultValue="">
          <option value="">Chọn khối đăng ký</option>
          {levels.map(l=><optgroup key={l.name} label={l.name}>{l.grades.map(g=><option key={g} value={g}>Khối {g}</option>)}</optgroup>)}
        </select>
        <textarea name="note" placeholder="Ghi chú hồ sơ" maxLength={1000}/>
        <button>Nhận hồ sơ</button>
      </form>
    </section>}
    <section>
      <h2>Hồ sơ học sinh ({rows.length})</h2>
      <input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Tìm theo họ tên, email hoặc số điện thoại"/>
      {!rows.length && <p>Chưa có hồ sơ phù hợp.</p>}
      {rows.map(a=><article key={a.id} className="py-4 border-b border-slate-100">
        <div className="flex flex-wrap justify-between gap-3">
          <b>{a.full_name} · Khối {a.grade}</b>
          <strong className={a.student_id?"text-emerald-700":"text-amber-700"}>{a.student_id?"Đã cấp tài khoản":a.submitted?"Chờ cấp tài khoản":"Đã tiếp nhận"}</strong>
        </div>
        <p>{a.email} · {a.phone}</p>
        {a.note && <p className="break-words">{a.note}</p>}
        {admissions && !a.submitted && <button onClick={()=>run("forward",{id:a.id})}>Chuyển phòng đào tạo</button>}
        {!admissions && !a.student_id && <form onSubmit={e=>run("admit",{...fields(e),id:a.id})}>
          <input type="password" name="password" minLength={8} required autoComplete="new-password" placeholder="Mật khẩu ban đầu"/>
          <button>Cấp tài khoản học sinh</button>
        </form>}
        {!admissions && a.student_id && <form onSubmit={e=>run("enroll",{...fields(e),email:a.email})}>
          <select name="room" required defaultValue="">
            <option value="">Chọn lớp khối {a.grade}</option>
            {data.classes.filter(c=>c.grade===a.grade).map(c=><option key={c.id} value={c.id} disabled={data["class-enrollments"].some(l=>l.student===a.student&&l.class_room===c.id)}>{c.name} · {c.subject} · {c.semester_label}</option>)}
          </select>
          <button>Xếp lớp</button>
        </form>}
      </article>)}
    </section>
  </>;
}

function AdmissionsConsole(){
  const {data,run}=useDesk();
  const [query,setQuery]=useState("");
  const [status,setStatus]=useState("");
  const [message,setMessage]=useState("");
  const applications=(data.applications||[]).filter((a:any)=>
    (!status||a.status===status) && ((a.full_name+" "+a.email+" "+a.phone+" "+(a.application_code||"")).toLowerCase().includes(query.toLowerCase()))
  );
  const statuses:[string,string][]=[['new','Mới nộp'],['missing_documents','Thiếu giấy tờ'],['valid','Hợp lệ'],['accepted','Trúng tuyển'],['rejected','Không đạt'],['enrolled','Đã nhập học']];
  return <>
    <section><h2>Đợt tuyển sinh</h2><form className="admission-campaign-form" onSubmit={async e=>{const f=e.currentTarget;if(await run('campaign',fields(e))){f.reset();setMessage('Đã tạo đợt tuyển sinh.')}}}>
      <input name="name" required placeholder="Tên đợt tuyển sinh"/><input name="opens_at" type="datetime-local" required/><input name="closes_at" type="datetime-local" required/><input name="quota" type="number" min="0" placeholder="Chỉ tiêu"/><label><input name="is_public" type="checkbox"/> Hiển thị công khai</label><button>Tạo đợt</button>
    </form>{message&&<p className="notice-success">{message}</p>}
    <div className="admission-campaigns">{(data['admission-campaigns']||[]).map((c:any)=><article key={c.id}><b>{c.name}</b><span>{c.opens_at?.slice(0,10)} → {c.closes_at?.slice(0,10)} · Chỉ tiêu {c.quota}</span><button onClick={()=>run('toggle-campaign',{id:c.id})}>{c.is_public?'Đang công khai':'Bật công khai'}</button></article>)}</div></section>
    <section><div className="roster-heading"><h2>Quản lý hồ sơ ({applications.length})</h2></div><div className="roster-toolbar"><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm mã hồ sơ, họ tên, email, SĐT"/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tất cả trạng thái</option>{statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div><div className="audit-scroll"><table className="roster-table admissions-table"><thead><tr><th>Mã hồ sơ</th><th>Thí sinh</th><th>Khối</th><th>Đợt</th><th>Trạng thái</th><th>Ghi chú</th><th>Chuyển PDT</th></tr></thead><tbody>{applications.map((a:any)=><tr key={a.id}><td><strong>{a.application_code||'—'}</strong></td><td><b>{a.full_name}</b><small>{a.email}</small><small>{a.phone}</small></td><td>{a.grade?`Khối ${a.grade}`:'—'}</td><td>{(data['admission-campaigns']||[]).find((c:any)=>c.id===a.campaign)?.name||'—'}</td><td><select value={a.status||'new'} onChange={e=>run('application-status',{id:a.id,status:e.target.value,note:a.note||''})}>{statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></td><td>{a.note||'—'}</td><td>{a.submitted?<span className="status-active">Đã chuyển</span>:<button onClick={()=>run('forward',{id:a.id})}>Chuyển hồ sơ</button>}</td></tr>)}</tbody></table></div></section>
  </>;
}

function TeacherRoster(){
  const {data,run}=useDesk();
  const [query,setQuery]=useState("");
  const teachers=data.users.filter(u=>data.roles.some(r=>r.id===u.role&&r.name==="Teacher"));
  const visible=teachers.filter(t=>(t.full_name+" "+t.email+" "+(t.education_code||"")).toLowerCase().includes(query.trim().toLowerCase()));
  return <section>
    <details className="teacher-create"><summary>Thêm giáo viên</summary><form onSubmit={async e=>{const form=e.currentTarget;if(await run("teacher",fields(e)))form.reset()}}><input name="name" required placeholder="Họ và tên giáo viên"/><input name="email" type="email" required placeholder="Email giáo viên"/><input name="password" type="password" minLength={8} required placeholder="Mật khẩu ban đầu"/><button>Thêm giáo viên</button></form></details>
    <div className="roster-toolbar">
      <label>Tìm giáo viên<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Họ tên, email hoặc mã giáo viên"/></label>
    </div>
    <div className="roster-heading"><h2>Danh sách giáo viên</h2><span>{visible.length} / {teachers.length} giáo viên</span></div>
    <div className="audit-scroll"><table className="roster-table teacher-table" aria-label="Danh sách giáo viên">
      <thead><tr><th>STT</th><th>Giáo viên</th><th>Mã giáo viên</th><th>Lớp phụ trách</th><th>Trạng thái</th></tr></thead>
      <tbody>{visible.map((t,index)=>{const rooms=data.classes.filter(c=>c.teacher===t.id);return <tr key={t.id}>
        <td>{index+1}</td>
        <td><div className="audit-person"><span data-role="Teacher">{t.full_name.trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase()}</span><div><b>{t.full_name}</b><small>{t.email}</small><small>Trường EduSpace</small><details><summary>Sửa</summary><form onSubmit={async e=>{const form=e.currentTarget;if(await run("edit-teacher",{...fields(e),id:t.id}))form.open=false}}><input name="name" defaultValue={t.full_name} required/><input name="email" type="email" defaultValue={t.email} required/><input name="password" type="password" minLength={8} placeholder="Mật khẩu mới (tùy chọn)"/><button>Lưu</button></form></details></div></div></td>
        <td><strong className="student-code">{t.education_code||"Chưa cấp"}</strong></td>
        <td>{rooms.length ? rooms.map(c=>c.name).join(", ") : "Chưa phân công lớp"}</td>
        <td><span className={t.is_active?"status-active":"status-inactive"}>{t.is_active?"Đang hoạt động":"Đã khóa"}</span><br/><button className="roster-delete" onClick={()=>run(t.is_active?"delete-teacher":"restore-teacher",{id:t.id})}>{t.is_active?"Khóa":"Khôi phục"}</button></td>
      </tr>})}</tbody>
    </table></div>
  </section>;
}

function StudentRoster(){
  const {data, name, run}=useDesk();
  const [query,setQuery]=useState("");
  const [grade,setGrade]=useState("");
  const [room,setRoom]=useState("");
  const students=data.users.filter(u=>data.roles.some(r=>r.id===u.role&&r.name==="Student"));
  const visible=students.filter(s=>
    (!grade || String(s.grade)===grade) &&
    (!room || data["class-enrollments"].some(e=>e.student===s.id&&e.class_room===room&&e.status==="active")) &&
    ((s.full_name+" "+s.email+" "+(s.education_code||"")).toLowerCase().includes(query.trim().toLowerCase()))
  );
  const enrolled=(student:string, classRoom:string)=>data["class-enrollments"].some(e=>e.student===student&&e.class_room===classRoom&&e.status==="active");
  return <section>
    <div className="roster-toolbar">
      <label>Tìm học sinh<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Họ tên, email hoặc mã số học sinh"/></label>
      <label>Khối<select value={grade} onChange={e=>{setGrade(e.target.value);setRoom("")}}><option value="">Tất cả khối</option>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>Khối {i+1}</option>)}</select></label>
      <label>Lớp<select value={room} onChange={e=>setRoom(e.target.value)}><option value="">Tất cả lớp</option>{data.classes.filter(c=>!grade||String(c.grade)===grade).map(c=><option key={c.id} value={c.id}>{c.name} · Khối {c.grade}</option>)}</select></label>
    </div>
    <div className="roster-heading"><h2>Danh sách học sinh</h2><span>{visible.length} / {students.length} học sinh</span></div>
    {!visible.length && <p>Không có học sinh phù hợp với bộ lọc.</p>}
    {!!visible.length && <div className="audit-scroll">
      <table className="roster-table" aria-label="Danh sách học sinh">
        <thead><tr><th>STT</th><th>Học sinh</th><th>Mã số học sinh</th><th>Khối</th><th>Lớp hiện tại</th><th>Thao tác</th></tr></thead>
        <tbody>{visible.map((s,index)=>{
          const classes=data.classes.filter(c=>c.grade===s.grade);
          const current=data["class-enrollments"].filter(e=>e.student===s.id&&e.status==="active").map(e=>name(e.class_room)).join(", ");
          return <tr key={s.id}>
            <td>{index+1}</td>
            <td><div className="audit-person"><span data-role="Student">{s.full_name.trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase()}</span><div><b>{s.full_name}</b><small>{s.email}</small><small>Trường EduSpace</small><details><summary>Sửa</summary><form onSubmit={async e=>{const form=e.currentTarget;if(await run("edit-student",{...fields(e),id:s.id}))form.open=false}}><input name="name" defaultValue={s.full_name} required/><input name="email" type="email" defaultValue={s.email} required/><input name="grade" type="number" min="1" max="12" defaultValue={s.grade||""} required/><button>Lưu</button></form></details></div></div></td>
            <td><strong className="student-code">{s.education_code || "Chưa cấp"}</strong></td>
            <td>Khối {s.grade||"—"}</td>
            <td>{current||"Chưa xếp lớp"}<br/><button className="roster-delete" onClick={()=>run(s.is_active?"delete-student":"restore-student",{id:s.id})}>{s.is_active?"Xóa":"Khôi phục"}</button></td>
            <td><form onSubmit={async e=>{const form=e.currentTarget;if(await run("enroll",{...fields(e),email:s.email,reason:"new"}))form.reset()}}>
              <select name="room" required defaultValue=""><option value="">Chọn lớp</option>{classes.map(c=><option key={c.id} value={c.id} disabled={enrolled(s.id,c.id)}>{c.name} · {c.subject}{enrolled(s.id,c.id)?" · Đã tham gia":""}</option>)}</select>
              <button disabled={!classes.length}>Thêm</button>
            </form></td>
          </tr>;
        })}</tbody>
      </table>
    </div>}
  </section>;
}

function Classes(){
  const {data,name,run}=useDesk();
  const [params,setParams]=useSearchParams();
  const [semester,setSemester]=useState("");
  const [teacher,setTeacher]=useState("");
  const [gradeFilter,setGradeFilter]=useState("");
  const [classFilter,setClassFilter]=useState("");
  const [studentSearch,setStudentSearch]=useState("");
  const teachers=data.users.filter(u=>u.is_active&&data.roles.some(r=>r.name==="Teacher"&&r.id===u.role));
  const editor = (c?: (typeof data.classes)[number]) => (
    <form key={c?.semester_label || "new"}
      onSubmit={async (e) => {
        const form = e.currentTarget;
        if (
          await run(c ? "edit-class" : "class", { ...fields(e), room: c?.id })
        )
          {
            if (!c) {
              form.reset();
              setParams({}, {replace:true});
            }
            setSemester("");
          }
      }}
    >
      {!c && <label>Giáo viên phụ trách<select name="teacher" required defaultValue="">
        <option value="">Chọn giáo viên</option>
        {teachers.map(t=><option key={t.id} value={t.id}>{t.full_name} · {t.email}</option>)}
      </select></label>}
      <input
        name="name"
        defaultValue={c?.name}
        placeholder="Tên lớp"
        required
      />
      <select
        aria-label="Khối lớp"
        name="grade"
        defaultValue={c?.grade ?? ""}
        required
      >
        <option value="">Chọn cấp học và khối lớp</option>
        {levels.map((l) => (
          <optgroup key={l.name} label={l.name}>
            {l.grades.map((g) => (
              <option key={g} value={g}>
                {l.name} · Khối {g}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <input
        name="subject"
        defaultValue={c?.subject}
        placeholder="Môn học"
        required
      />
      <input
        name="schedule"
        placeholder="Lịch học · Thứ 2, 8h, phòng 101"
        maxLength={200}
        defaultValue={c?.schedule}
      />
      <SemesterFields room={c}/>
      <button>{c ? "Cập nhật" : "Tạo lớp"}</button>
    </form>
  );

  return <>
    {params.get("create")==="1" && <section id="create-class"><button type="button" className="modal-close" onClick={()=>setParams({}, {replace:true})}>×</button><h2>Tạo lớp mới</h2>{editor()}</section>}
    <div className="class-filters flex flex-wrap items-end gap-3">
      <SemesterFilter value={semester} change={setSemester}/>
      <label>Khối
        <select value={gradeFilter} onChange={e=>{setGradeFilter(e.target.value);setClassFilter("")}} aria-label="Lọc theo khối">
          <option value="">Tất cả khối</option>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>Khối {i+1}</option>)}
        </select>
      </label>
      <label>Lớp
        <select value={classFilter} onChange={e=>setClassFilter(e.target.value)} aria-label="Lọc theo lớp">
          <option value="">Tất cả lớp</option>{data.classes.filter(c=>!gradeFilter||String(c.grade)===gradeFilter).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="teacher-filter">Giáo viên phụ trách
        <select value={teacher} onChange={e=>setTeacher(e.target.value)} aria-label="Lọc theo giáo viên">
          <option value="">Tất cả giáo viên</option>
          {teachers.map(t=><option key={t.id} value={t.id}>{t.full_name}</option>)}
        </select>
      </label>
    </div>
    {!data.classes.length && <section>Chưa có lớp. Chọn Tạo lớp học để phân công giáo viên.</section>}
    {data.classes.filter(c=>(!semester||String(c.semester)===semester)&&(!teacher||c.teacher===teacher)&&(!gradeFilter||String(c.grade)===gradeFilter)&&(!classFilter||c.id===classFilter)).map(c=><section key={c.id}>
      <small>{gradeLabel(c)}</small>
      <h2>{c.name} · {c.subject}</h2>
      <p>Giáo viên phụ trách · {name(c.teacher)}</p>
      <details><summary>Chỉnh sửa lớp</summary>{editor(c)}
        <button onClick={()=>confirm("Xóa lớp trống?")&&run("delete-class",{room:c.id})}>Xóa lớp trống</button>
      </details>
      <details><summary>Danh sách và xếp lớp</summary>
        <input type="search" value={studentSearch} onChange={e=>setStudentSearch(e.target.value)} placeholder="Tìm học sinh bằng email" aria-label={`Tìm học sinh trong lớp ${c.name}`}/>
        <form onSubmit={async e=>{
          const form=e.currentTarget;
          if(await run("enroll",{...fields(e),room:c.id}))form.reset()
        }}>
          <input name="email" type="email" list={"students-"+c.id} required placeholder="Email học sinh đúng khối"/>
          <datalist id={"students-"+c.id}>{data.users.filter(u=>u.grade===c.grade&&u.is_active).map(u=><option key={u.id} value={u.email}>{u.full_name}</option>)}</datalist>
          <button>Xếp lớp</button>
        </form>
        <form className="bulk-enroll-form" onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          const input=form.elements.namedItem("roster") as HTMLInputElement;
          const file=input.files?.[0];
          if(!file)return;
          const payload=new FormData();
          payload.append("room",c.id);
          payload.append("file",file);
          if(await run("enroll-bulk",payload)){form.reset()}
        }}>
          <label>Nhập nhiều học sinh<input name="roster" type="file" accept=".xlsx,.pdf,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,text/csv" required/></label>
          <small>Hỗ trợ XLSX, PDF hoặc CSV có email học sinh. Khối sẽ tự lấy theo lớp.</small>
          <button>Thêm danh sách</button>
        </form>
        {data["class-enrollments"].filter(l=>l.class_room===c.id && (data.users.find(u=>u.id===l.student)?.email||"").toLowerCase().includes(studentSearch.trim().toLowerCase())).map(l=><div className="flex flex-wrap justify-between gap-2 py-2" key={l.id}>
          <span>{name(l.student)} · {data.users.find(u=>u.id===l.student)?.email}</span>
          <button onClick={()=>l.status==="active"?confirm("Ngừng tham gia lớp?")&&run("remove",{id:l.id}):run("restore",{id:l.id})}>{l.status==="active"?"Ngừng tham gia":"Khôi phục"}</button>
        </div>)}
      </details>
    </section>)}
  </>;
}
