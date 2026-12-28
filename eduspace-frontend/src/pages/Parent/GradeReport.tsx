import { useState } from "react";
import { ChartColumn, ChevronDown } from "lucide-react";
import { useDesk, date } from "../../components/desk";
import { displayScore, rating, report, levels } from "./grades";
import "./grades.css";

type Subject = ReturnType<typeof report>[number]["rows"][number];

function SubjectResult({row}:{row:Subject}) {
  const {name}=useDesk();
  const [expected,setExpected]=useState(7);
  const {average,count,tasks,level}=row;
  const remaining=tasks.length-count;
  const projected=remaining ? (row.sum+remaining*expected)/tasks.length : 0;
  return <details className="subject-grade">
    <summary>
      <span><b>{row.subject}</b><small>{count}/{tasks.length} bài đã chấm</small></span>
      <span className="mark"><b>{displayScore(average)}</b>
        <span className="scale"><i style={{width:(average??0)*10+"%",background:level.color}}/></span>
      </span>
      <span className="grade-tag" style={{color:level.color}}>{level.label}</span>
      <ChevronDown size={16}/>
    </summary>
    <div className="subject-work">
      {tasks.length===0&&<p>Giáo viên chưa giao bài cho môn này.</p>}
      {tasks.map(({a,submission,score})=><div className="grade-task" key={a.id}>
        <div><b>{a.title}</b>
          <small>{name(a.class_room)} · {submission?"Nộp lúc "+date(submission.submitted_at):"Hạn "+date(a.due_date)}</small>
          {submission?.ai_feedback&&<p>{submission.ai_feedback}</p>}
        </div>
        <b>{score!==null?displayScore(score)+"/10":submission?"Chờ chấm":"Chưa nộp"}</b>
      </div>)}
      {remaining>0&&<div className="grade-whatif">
        <label>Thử tính nếu {remaining} bài chưa có điểm đạt trung bình <b>{displayScore(expected)}/10</b>
          <input type="range" min="0" max="10" step="0.1" value={expected} onChange={e=>setExpected(Number(e.target.value))}/>
        </label>
        <output>Trung bình giả định <b>{displayScore(projected)}/10 · {rating(projected).label}</b></output>
      </div>}
    </div>
  </details>
}

export default function GradeReport(){
  const {data,name}=useDesk();
  const children=[...new Set(data["parent-student-links"].map(l=>l.student))];
  const [selected,setSelected]=useState("");
  const [semester,setSemester]=useState("");
  const child=children.includes(selected)?selected:children[0];
  if(!child)return <section>Chưa có học sinh liên kết với tài khoản này.</section>;
  const terms=report(data,child);
  const filter=terms.some(t=>t.id===semester)?semester:"";
  return <div className="parent-grades">
    <section>
      <div className="grade-filters">
        <label>Học sinh<select value={child} onChange={e=>{setSelected(e.target.value);setSemester("")}}>
          {children.map(id=><option key={id} value={id}>{name(id)}</option>)}
        </select></label>
        <label>Học kỳ<select value={filter} onChange={e=>setSemester(e.target.value)}>
          <option value="">Tất cả học kỳ</option>
          {terms.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}
        </select></label>
      </div>
      <small>Điểm trung bình tính đều các bài đã chấm trên thang 10. Nếu con giữ mức điểm này, mức tham khảo của môn sẽ như bảng dưới đây.</small>
    </section>
    {!terms.length&&<section>Học sinh chưa tham gia lớp nào.</section>}
    {terms.filter(t=>!filter||t.id===filter).map(t=><section key={child+t.id}>
      <h2 className="flex items-center gap-2"><ChartColumn size={21}/>{t.label}</h2>
      {t.id==="null"&&<small>Giáo viên chưa chọn học kỳ cho các lớp này. Điểm được hiển thị riêng.</small>}
      <div className="grade-counts">{levels.map(level=><div key={level.label} style={{color:level.color}}>
        <b>{t.rows.filter(r=>r.level===level).length}</b> {level.label}
      </div>)}</div>
      <div className="grade-head"><span>Môn học</span><span>Điểm TB / 10</span><span>Mức tham khảo</span></div>
      {t.rows.map(row=><SubjectResult key={row.subject} row={row}/>)}
      <small>Chọn từng môn để xem bài làm, nhận xét và thử tính điểm cho các bài còn lại.</small>
    </section>)}
    <section><b>Quy ước tham khảo của EduSpace</b>
      <p>Giỏi từ 8 điểm · Khá từ 6,5 đến dưới 8 · Trung bình từ 5 đến dưới 6,5 · Yếu dưới 5.</p>
      <small>Mức này chỉ phản ánh bài tập trên hệ thống. Nhà trường quyết định kết quả chính thức. Bài chưa nộp và bài chờ chấm không tính vào điểm trung bình.</small>
    </section>
  </div>
}
