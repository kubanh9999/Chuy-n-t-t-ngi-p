import { useEffect, useState } from "react";
import { AlarmClock, BookOpen, CheckCircle2, ChevronDown, Clock3, ClipboardList, GraduationCap } from "lucide-react";
import { useDesk, date } from "../../components/desk";
import { report, displayScore } from "./grades";
import "./progress.css";

type Task = ReturnType<typeof report>[number]["rows"][number]["tasks"][number];
const deadline = (t:Task) => t.a.due_date ? Date.parse(t.a.due_date) : Infinity;

export default function ParentProgress() {
  const {data,name}=useDesk();
  const [student,setStudent]=useState("");
  const [term,setTerm]=useState("");
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),60000);
    return ()=>clearInterval(timer);
  },[]);
  const children=[...new Set(data["parent-student-links"].map(l=>l.student))];
  const child=children.includes(student)?student:children[0];
  if(!child)return <section>Chưa có học sinh liên kết với tài khoản này.</section>;
  const terms=report(data,child);
  const selected=terms.some(t=>t.id===term)?term:"";
  const visible=terms.filter(t=>!selected||t.id===selected);
  const tasks=visible.flatMap(t=>t.rows.flatMap(r=>r.tasks));
  const todo=tasks.filter(t=>!t.submission).sort((a,b)=>deadline(a)-deadline(b));
  const done=tasks.length-todo.length;
  const waiting=tasks.filter(t=>t.submission&&t.score===null).length;
  const late=todo.filter(t=>deadline(t)<=now).length;
  const percent=tasks.length?Math.round(100*done/tasks.length):0;
  function taskRow(t:Task){
    const overdue=deadline(t)<=now;
    const status=t.submission?(t.score===null?"Chờ chấm":displayScore(t.score)+"/10"):overdue?"Quá hạn":deadline(t)-now<=86400000?"Hạn trong 24 giờ":"Chưa nộp";
    return <div className="pp-task" key={t.a.id}>
      <div><b>{t.a.title}</b>
        <small>{t.a.subject} · {name(t.a.class_room)}</small>
        <small>{t.submission?"Đã nộp "+date(t.submission.submitted_at):t.a.due_date?"Hạn nộp "+date(t.a.due_date):"Không giới hạn thời gian"}</small>
      </div>
      <span className={t.submission?(t.score===null?"pending":"done"):overdue?"late":"todo"}>{status}</span>
    </div>
  }
  return <div className="pp">
    <div className="pp-filters">
      <label>Học sinh<select value={child} onChange={e=>{setStudent(e.target.value);setTerm("")}}>
        {children.map(id=><option key={id} value={id}>{name(id)}</option>)}
      </select></label>
      <label>Học kỳ<select value={selected} onChange={e=>setTerm(e.target.value)}>
        <option value="">Tất cả học kỳ</option>
        {terms.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}
      </select></label>
    </div>
    <div key={child+":"+selected}>
      <div className="pp-overview">
        <div className="pp-lead">
          <div className="pp-ring" style={{background:"conic-gradient(#60e6cf "+percent+"%,#ffffff2b 0)"}}>
            <b>{tasks.length?percent+"%":"—"}</b>
          </div>
          <div><span>Tỷ lệ nộp bài</span><h2>{name(child)}</h2>
            {tasks.length?"Đã nộp "+done+" trong "+tasks.length+" bài tập":terms.length?"Chưa có bài tập được giao":"Chưa tham gia lớp học"}
          </div>
        </div>
        <div className="pp-stats">
          <div><ClipboardList size={20}/>Chưa nộp<b>{todo.length}</b></div>
          <div><AlarmClock size={20}/>Trong đó quá hạn<b>{late}</b></div>
          <div><Clock3 size={20}/>Chờ chấm<b>{waiting}</b></div>
        </div>
      </div>
      {tasks.length>0&&<section>
        <h2><AlarmClock size={20}/>Bài cần chú ý</h2>
        {todo.length===0?<p className="pp-clear"><CheckCircle2 size={18}/>Con đã nộp đủ các bài được giao.</p>:<>
          {todo.slice(0,3).map(taskRow)}
          {todo.length>3&&<details><summary>Xem thêm {todo.length-3} bài chưa nộp</summary>{todo.slice(3).map(taskRow)}</details>}
        </>}
      </section>}
      {visible.map(t=><section key={t.id}>
        <h2><GraduationCap size={22}/>{t.label}</h2>
        <small>Chọn môn để xem bài đã nộp, hạn nộp và điểm từng bài.</small>
        {t.rows.map(r=>{
          const total=r.tasks.length;
          const submitted=r.tasks.filter(x=>x.submission).length;
          const overdue=r.tasks.filter(x=>!x.submission&&deadline(x)<=now).length;
          return <details key={r.subject} className="pp-subject">
            <summary>
              <div><b><BookOpen size={16}/>{r.subject}</b>
                <small>{!total?"Chưa có bài tập":submitted+"/"+total+" bài đã nộp"}{overdue>0&&<em> · {overdue} quá hạn</em>}</small>
              </div>
              <progress aria-label={"Tiến độ "+r.subject} max={total||1} value={submitted}/>
              <div className="pp-score"><small>Điểm TB</small><b>{displayScore(r.average)}</b></div>
              <ChevronDown size={17}/>
            </summary>
            {total?[...r.tasks].sort((a,b)=>Number(!!a.submission)-Number(!!b.submission)||deadline(a)-deadline(b)).map(taskRow):<small>Giáo viên chưa giao bài cho môn này.</small>}
          </details>
        })}
      </section>)}
    </div>
  </div>
}
