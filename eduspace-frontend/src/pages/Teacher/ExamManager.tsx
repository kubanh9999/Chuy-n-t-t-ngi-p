import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { date, fields, subjectsFor, useDesk, type Data } from "../../components/desk";

type Task = Data["assignments"][number];

export default function ExamManager({roomId}:{roomId:string}) {
  const {data,run}=useDesk();
  const [editing,setEditing]=useState("");
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[]);
  const exams=data.assignments.filter(a=>a.class_room===roomId && a.exam_kind);
  const current=exams.find(a=>a.id===editing);
  return <>
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Đề kiểm tra và đề thi ({exams.length})</h2>
        <button onClick={()=>setEditing(editing?"":"new")}>{editing?"Đóng trình soạn":"+ Soạn đề mới"}</button>
      </div>
      {editing && <Editor key={editing} roomId={roomId} task={current} done={()=>setEditing("")}/>}
    </section>
    {!editing && !exams.length && <section>Soạn đề và lưu nháp để mở khi vào lớp, hoặc hẹn giờ trước.</section>}
    {!editing && exams.map(a=>{
      const start=a.opens_at && Date.parse(a.opens_at);
      const status=!start?"Bản nháp":now<start?"Đã hẹn giờ":now<Date.parse(a.due_date)?"Đang mở":"Đã kết thúc";
      const questions=data.questions.filter(q=>q.assignment===a.id).sort((x,y)=>x.position-y.position);
      return <section key={a.id}>
        <small>{a.exam_kind==="test"?"Kiểm tra":"Thi"} · {a.subject} · {a.duration_minutes} phút · {a.type==="essay"?"Tự luận":"Trắc nghiệm"}</small>
        <h2>{a.title} · {status}</h2>
        <details className="my-3">
          <summary>Xem đề ({questions.length} câu)</summary>
          {questions.map((q,i)=><div className="my-3 whitespace-pre-wrap" key={q.id}>
            <b>{i+1}. {q.content}</b>
            {Object.entries(q.options_json??{}).map(([k,v])=><p key={k}>{k}. {v}{q.correct_answer===k?" ✓":""}</p>)}
          </div>)}
        </details>
        {a.opens_at ? <>
          <p>Mở: {date(a.opens_at)} · Đóng: {date(a.due_date)}</p>
          <Link className="font-semibold" to={"?tab=4&room="+roomId+"&assignment="+a.id}>
            Xem bài nộp và chấm điểm ({data.submissions.filter(s=>s.assignment===a.id).length})
          </Link>
        </> : <>
          <div className="flex flex-wrap gap-3">
            <button onClick={()=>setEditing(a.id)}>Sửa đề</button>
            <button onClick={()=>confirm("Mở đề ngay cho cả lớp trong "+a.duration_minutes+" phút?") &&
              run("publish-exam",{id:a.id,mode:"open"})}>Mở đề ngay</button>
          </div>
          <form onSubmit={e=>{
            const values=fields(e);
            if(confirm("Giao đề theo giờ đã chọn?")) void run("publish-exam",{id:a.id,mode:"schedule",start:new Date(values.start).toISOString()});
          }}>
            <label>Giờ mở đề <input type="datetime-local" required name="start"/></label>
            <button>Hẹn giờ mở</button>
          </form>
        </>}
      </section>;
    })}
  </>;
}

function Editor({roomId,task,done}:{roomId:string;task?:Task;done:()=>void}) {
  const {data,run}=useDesk();
  const room=data.classes.find(c=>c.id===roomId)!;
  const existing=data.questions.filter(q=>q.assignment===task?.id).sort((x,y)=>x.position-y.position);
  const [essay,setEssay]=useState(task?.type==="essay");
  const [count,setCount]=useState(existing.length||1);
  const [mode,setMode]=useState("draft");
  return <form onSubmit={async e=>{
    const f=fields(e);
    const questions=Array.from({length:count},(_,i)=>Object.fromEntries(
      ["content","A","B","C","D","answer"].map(k=>[k,f[k+i]])));
    if(mode!=="draft" && !confirm("Giao đề cho cả lớp? Sau khi giao, đề sẽ được khóa chỉnh sửa."))return;
    if(await run("exam",{room:roomId,id:task?.id,title:f.title,subject:f.subject,kind:f.kind,
      format:essay?"essay":"quiz",minutes:f.minutes,mode,prompt:f.prompt,questions:essay?undefined:questions,
      start:mode==="schedule"?new Date(f.start).toISOString():undefined}))done();
  }}>
    <label>Loại đề <select name="kind" defaultValue={task?.exam_kind||"test"}>
      <option value="test">Kiểm tra</option><option value="exam">Thi</option>
    </select></label>
    <label>Môn học <input name="subject" list="exam-subjects" required maxLength={100} defaultValue={task?.subject||room.subject}/></label>
    <datalist id="exam-subjects">{subjectsFor(data,room).map(s=><option key={s}>{s}</option>)}</datalist>
    <input name="title" placeholder="Tên đề kiểm tra hoặc bài thi" maxLength={200} required defaultValue={task?.title}/>
    <label>Thời lượng (phút) <input name="minutes" type="number" min={1} max={300} required defaultValue={task?.duration_minutes||45}/></label>
    <label>Hình thức <select value={essay?"essay":"quiz"} onChange={e=>setEssay(e.target.value==="essay")}>
      <option value="quiz">Trắc nghiệm · Tự chấm</option><option value="essay">Tự luận · Giáo viên chấm</option>
    </select></label>
    {essay ? <textarea rows={7} required maxLength={10000} name="prompt" placeholder="Nhập đề tự luận…" defaultValue={task?.type==="essay"?existing[0]?.content:""}/> :
      <>
        {Array.from({length:count},(_,i)=>{
          const q=task?.type==="quiz"?existing[i]:undefined;
          return <fieldset key={i} className="w-full space-y-2 rounded-xl bg-slate-50 p-4">
            <b>Câu {i+1}</b>
            <textarea name={"content"+i} required maxLength={2000} placeholder="Nội dung câu hỏi" defaultValue={q?.content}/>
            <div className="grid gap-2 sm:grid-cols-2">
              {["A","B","C","D"].map(k=><input key={k} name={k+i} required maxLength={500} placeholder={"Lựa chọn "+k} defaultValue={q?.options_json?.[k]}/>)}
            </div>
            <select name={"answer"+i} required defaultValue={q?.correct_answer||""}>
              <option value="">Đáp án đúng</option>
              {["A","B","C","D"].map(k=><option key={k}>{k}</option>)}
            </select>
          </fieldset>;
        })}
        {count<50 && <button type="button" onClick={()=>setCount(count+1)}>+ Thêm câu</button>}
        {count>1 && <button type="button" onClick={()=>setCount(count-1)}>Bỏ câu cuối</button>}
      </>}
    <div className="w-full border-t border-slate-200 pt-3">
      <label>Giao đề <select value={mode} onChange={e=>setMode(e.target.value)}>
        <option value="draft">Lưu nháp, mở thủ công sau</option>
        <option value="open">Mở ngay</option>
        <option value="schedule">Hẹn giờ mở</option>
      </select></label>
      {mode==="schedule" && <label> Ngày giờ mở <input type="datetime-local" name="start" required/></label>}
      <small>Thời gian tính chung từ lúc mở đề. Học sinh vào muộn chỉ được làm trong thời gian còn lại.</small>
    </div>
    <button>{mode==="draft"?"Lưu đề nháp":mode==="open"?"Mở đề ngay":"Giao đề theo lịch"}</button>
  </form>;
}
