import { useState } from "react";
import { SemesterFilter } from "../../components/Semester";
import { ChevronRight, Search } from "lucide-react";
import "./ClassPicker.css";
import { Link, useSearchParams } from "react-router-dom";
import { date, gradeLabel, useDesk } from "../../components/desk";

const states = ["Chưa có bài nộp", "Chưa chấm", "Đang chấm", "Đã chấm hết"];
const colors = ["#52677e", "#a34709", "#185cb1", "#087554"];

export default function GradingProgress() {
  const {data, name} = useDesk();
  const [params,setParams] = useSearchParams();
  const room = params.get("room") || "";
  const status = params.get("status") || "";
  const students = params.get("report") === "students";
  function filter(key:string, value:string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key,value);
    else next.delete(key);
    setParams(next,{replace:true});
  }
  const selected = data.classes.find(c=>c.id===room);
  const active = data["class-enrollments"].filter(e=>e.status==="active");
  const members = new Set(active.map(e=>e.class_room+":"+e.student));
  const classes = new Map(data.assignments.map(a=>[a.id,a.class_room]));
  const submitted = data.submissions.filter(s=>s.status!=="draft" &&
    members.has(classes.get(s.assignment)+":"+s.student));
  const counts = new Map<string,{total:number; graded:number}>();
  for (const s of submitted) {
    const count = counts.get(s.assignment) ?? {total:0,graded:0};
    count.total++;
    if (s.score != null) count.graded++;
    counts.set(s.assignment,count);
  }
  const [query,setQuery] = useState("");
  const [grade,setGrade] = useState("");
  const [semester,setSemester] = useState("");
  const [waiting,setWaiting] = useState(false);
  if (!selected) {
    const normalize = (text:string) => text.toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d").trim();
    const grades = [...new Set(data.classes.map(c=>c.grade).filter(g=>g!=null))].sort((a,b)=>a-b);
    const rooms = data.classes.map(c=>{
      const assignments = data.assignments.filter(a=>a.class_room===c.id && (!a.exam_kind||a.opens_at));
      const pending = assignments.reduce((sum,a)=>{
        const count = counts.get(a.id);
        return sum + (count ? count.total-count.graded : 0);
      },0);
      return {c,pending,tasks:assignments.length,size:active.filter(e=>e.class_room===c.id).length};
    }).filter(({c,pending})=>(!waiting || pending>0) && (!grade || grade===String(c.grade)) &&
      (!semester || semester===String(c.semester)) &&
      normalize([c.name,c.subject,gradeLabel(c)].join(" ")).includes(normalize(query)))
      .sort((a,b)=>b.pending-a.pending || (a.c.grade??99)-(b.c.grade??99) || a.c.name.localeCompare(b.c.name,"vi"));
    return <section className="class-picker">
      <div className="picker-top">
        <h2>Danh sách lớp <span aria-live="polite">{rooms.length}</span></h2>
        <button aria-pressed={waiting} onClick={()=>setWaiting(!waiting)}>Có bài chờ chấm</button>
      </div>
      <div className="picker-tools">
        <label><Search size={18} aria-hidden/>
          <input type="search" aria-label="Tìm lớp" placeholder="Tìm theo tên lớp hoặc môn học" value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        <select aria-label="Lọc theo khối" value={grade} onChange={e=>setGrade(e.target.value)}>
          <option value="">Tất cả khối</option>
          {grades.map(g=><option key={g} value={g}>Khối {g}</option>)}
        </select>
        <SemesterFilter value={semester} change={setSemester}/>
      </div>
      <div className="picker-line picker-head" aria-hidden="true">
        <span>Lớp học</span><span>Học sinh</span><span>Bài tập</span><span>Chờ chấm</span>
      </div>
      {rooms.map(({c,size,tasks,pending})=>
        <Link key={c.id} className="picker-line picker-row" to={"?tab=4&room="+c.id}>
          <span className="picker-name"><b>{c.name}</b><small>{gradeLabel(c)}</small></span>
          <span>{size}<em> học sinh</em></span>
          <span>{tasks}<em> bài tập</em></span>
          <span><b className={pending?"has-work":""}>{pending} bài<em> chờ chấm</em></b></span>
          <ChevronRight size={18} aria-hidden/>
        </Link>)}
      {!rooms.length && <div className="p-6 text-center">
        {data.classes.length ? <>Không có lớp phù hợp. <button className="notice-link" onClick={()=>{setQuery("");setGrade("");setSemester("");setWaiting(false)}}>Xóa bộ lọc</button></> : "Bạn chưa có lớp học."}
      </div>}
    </section>;
  }
  const roster = active.filter(e=>e.class_room===room);
  const tasks = data.assignments.filter(a=>a.class_room === room && (!a.exam_kind||a.opens_at)).map(a=>{
    const {total,graded} = counts.get(a.id) ?? {total:0,graded:0};
    const pending = total - graded;
    const state = !total ? 0 : !graded ? 1 : pending ? 2 : 3;
    return {a,total,graded,pending,state};
  });
  const rows = tasks.filter(t=>!status || String(t.state)===status)
    .sort((a,b)=>b.pending-a.pending || b.total-a.total);
  const ids = new Set(tasks.map(t=>t.a.id));
  const submissions = submitted.filter(s=>ids.has(s.assignment));
  const task = tasks.find(t=>t.a.id===params.get("assignment"))?.a;
  if (task) {
    const byStudent = new Map(submissions.filter(s=>s.assignment===task.id).map(s=>[s.student,s]));
    const total = byStudent.size;
    const graded = [...byStudent.values()].filter(s=>s.score != null).length;
    const users = new Map(data.users.map(u=>[u.id,u]));
    const group = params.get("group");
    const visible = roster.filter(e=>group==="submitted" ? byStudent.has(e.student)
      : group==="missing" ? !byStudent.has(e.student) : true);
    const back = new URLSearchParams(params);
    back.delete("assignment");
    back.delete("group");
    return <>
      <Link className="font-semibold text-blue-700" to={"?"+back}>← Bài tập của {selected.name}</Link>
      <section className="assignment-summary">
        <small>{selected.name} · {task.subject}</small>
        <h2>{task.title}</h2>
        <p>Hạn nộp: {date(task.due_date)}</p>
        <div className="my-2 flex flex-wrap items-center justify-between gap-2">
          <strong>{byStudent.size}/{roster.length} học sinh đã nộp</strong>
          {!!byStudent.size && <Link className="font-semibold text-blue-700 hover:underline" to={"?class="+room+"&view=3&task="+task.id}>Xem và chấm bài →</Link>}
        </div>
        <progress aria-label="Tỷ lệ nộp bài" max={roster.length || 1} value={byStudent.size}/>
      </section>
      <section className="assignment-summary">
        <h2>Tổng quan chấm bài</h2>
        <div className="my-2 grid grid-cols-3 gap-2 text-center">
          {[["Đã nộp",total],["Chờ chấm",total-graded],["Đã chấm",graded]].map(([label,n],i)=>
            <div key={label} className="rounded-lg bg-slate-50 py-2">
              <small>{label}</small><strong className="block text-xl" style={{color:colors[[2,1,3][i]]}}>{n}</strong>
            </div>)}
        </div>
        <p>{total ? Math.round(graded/total*100)+"% bài nộp đã có điểm" : "Chưa có bài nộp"}</p>
        <progress aria-label="Tỷ lệ đã chấm" value={graded} max={total||1}/>
        <small>Tính trên bài đã nộp, bao gồm bài trắc nghiệm tự động chấm.</small>
      </section>
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2>Danh sách học sinh</h2>
          <div role="group" aria-label="Tình trạng nộp bài" className="flex flex-wrap gap-2 text-sm">
            {[
              {key:"", label:"Tất cả", count:roster.length},
              {key:"submitted", label:"Đã nộp", count:total},
              {key:"missing", label:"Chưa nộp", count:roster.length-total},
            ].map(({key,label,count})=>
              <button key={key} type="button" value={key} aria-pressed={(group || "")===key}
                onClick={()=>filter("group",key)}>
                {label} ({count})
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table aria-label="Tình hình nộp bài" className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{["Họ và tên","Email","Trạng thái","Thời gian nộp","Điểm"].map(h=>
                <th scope="col" key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map(e=>{
                const student = users.get(e.student);
                const work = byStudent.get(e.student);
                return <tr key={e.id} className="border-t border-slate-100 hover:bg-blue-50">
                  <th scope="row" className="p-3 font-semibold">{student?.full_name || name(e.student)}</th>
                  <td className="p-3 text-slate-600">{student?.email || "—"}</td>
                  <td className="p-3">
                    <span className={"whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold " +
                      (work ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>
                      {work ? "Đã nộp" : "Chưa nộp"}
                    </span>
                  </td>
                  <td className="p-3 tabular-nums">{work?.submitted_at ? date(work.submitted_at) : "—"}</td>
                  <td className="whitespace-nowrap p-3">
                    {!work ? "—" : work.score == null ? (
                      <Link className="font-semibold hover:underline"
                        aria-label={"Chờ chấm bài của "+name(e.student)}
                        to={"?class="+room+"&view=3&task="+task.id+"&submission="+work.id}>
                        Chờ chấm →
                      </Link>
                    ) : work.score+"/10"}
                  </td>
                </tr>;
              })}
              {!visible.length && <tr><td colSpan={5} className="p-6 text-center text-slate-500">
                {!roster.length ? "Lớp chưa có học sinh." : group==="missing" ? "Cả lớp đã nộp bài." : "Chưa có học sinh nộp bài."}
              </td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>;
  }
  return <>
    <Link className="font-semibold text-blue-700" to="?tab=4">← Danh sách lớp</Link>
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2>{selected.name}</h2><small>{gradeLabel(selected)} · {roster.length} học sinh</small></div>
        <select aria-label="Chuyển lớp" value={room} onChange={e=>setParams({tab:"4",room:e.target.value,report:students?"students":"grading"})}>
          {data.classes.map(c=><option key={c.id} value={c.id}>{c.name} {c.semester_label}</option>)}
        </select>
      </div>
    </section>
    <div className="room-switch">
      <button aria-pressed={!students} onClick={()=>filter("report","")}>Tiến độ chấm bài</button>
      <button aria-pressed={students} onClick={()=>filter("report","students")}>Tiến độ học sinh</button>
    </div>
    {students ? <section>
      <h2>Tiến độ từng học sinh</h2>
      {!roster.length ? <p>Lớp chưa có học sinh.</p> : <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50"><tr>
            {["Học sinh","Đã nộp / Đã giao","Chưa nộp","Chờ chấm","Đã chấm","Điểm TB"].map(h=><th key={h} className="p-3">{h}</th>)}
          </tr></thead>
          <tbody>{roster.map(e=>{
            const work = submissions.filter(s=>s.student===e.student);
            const marked = work.filter(s=>s.score!=null);
            const missing = tasks.filter(t=>!work.some(s=>s.assignment===t.a.id));
            return <tr key={e.id} className="border-b border-slate-100">
              <th scope="row" className="p-3">{name(e.student)}</th>
              <td className="p-3">{work.length} / {tasks.length}</td>
              <td className="p-3">{missing.length ? <details>
                <summary>{missing.length} bài</summary>
                {missing.map(({a})=><small key={a.id}>{a.subject} · {a.title}</small>)}
              </details> : 0}</td>
              <td className="p-3">{work.length-marked.length}</td>
              <td className="p-3">{marked.length}</td>
              <td className="p-3">{marked.length ? (marked.reduce((sum,s)=>sum+Number(s.score),0)/marked.length).toFixed(2) : "—"}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </section> : <>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2>Bài tập ({rows.length})</h2>
          <select aria-label="Lọc theo tiến độ chấm" value={status} onChange={e=>filter("status",e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {states.map((s,i)=><option key={s} value={i}>{s} ({tasks.filter(t=>t.state===i).length})</option>)}
          </select>
        </div>
        {!rows.length ? <p>Không có bài tập phù hợp.</p> : <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600"><tr>
              {["Bài tập / Môn","Đã nộp / Sĩ số","Chưa nộp","Chờ chấm","Trạng thái"].map(h=><th className="p-3" key={h}>{h}</th>)}
            </tr></thead>
            <tbody>{rows.map(({a,total,pending,state})=>{
              const detail = new URLSearchParams(params);
              detail.set("assignment",a.id);
              return <tr key={a.id} className="cursor-pointer border-b border-slate-100 hover:bg-blue-50"
                onClick={e=>{if (!(e.target as Element).closest("a")) setParams(detail)}}>
              <td className="max-w-xs p-3"><Link className="font-semibold text-blue-700 hover:underline" to={"?"+detail}>{a.title} →</Link><small>{a.subject}</small></td>
              <td className="p-3">{total} / {roster.length}<progress className="block" aria-label={a.title} value={total} max={roster.length||1}/></td>
              <td className="p-3">{roster.length-total}</td>
              <td className="p-3 font-semibold">{pending}</td>
              <td className="p-3 font-medium" style={{color:colors[state]}}>{states[state]}</td>
            </tr>})}</tbody>
          </table>
        </div>}
      </section>
    </>}
  </>;
}
