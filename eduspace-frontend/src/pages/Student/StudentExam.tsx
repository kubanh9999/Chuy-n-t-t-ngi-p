import { useEffect, useState } from "react";
import { api } from "../../store/authStore";
import { date, useDesk, type Data } from "../../components/desk";
import { SubmitWork, SubmissionContent } from "../../components/WrittenWork";

function clock(seconds:number) {
  return [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
    .map(n=>String(n).padStart(2,"0")).join(":");
}

export default function StudentExam({task}:{task:Data["assignments"][number]}) {
  const {data}=useDesk();
  const result=data.submissions.find(s=>s.assignment===task.id);
  const [paper,setPaper]=useState<Data["questions"]>([]);
  const [offset,setOffset]=useState(0);
  const [now,setNow]=useState(()=>Date.now());
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const start=Date.parse(task.opens_at!);
  const end=Date.parse(task.due_date);
  const left=Math.max(0,Math.ceil((end-now)/1000));
  const waiting=now<start;
  useEffect(()=>{
    if(result || now>=end) return;
    const timer=setTimeout(()=>setNow(Date.now()+offset),1000);
    return ()=>clearTimeout(timer);
  },[result,now,end,offset]);
  async function enter(){
    setLoading(true);
    setError("");
    try{
      const response=await api("exams/"+task.id);
      const server=Date.parse(response.now);
      setOffset(server-Date.now());
      setNow(server);
      setPaper(response.questions);
      if(!response.questions.length) setError("Đề chưa mở, đã đóng hoặc đã nộp. Hãy tải lại để cập nhật.");
    }catch(err){setError((err as Error).message);}
    finally{setLoading(false);}
  }
  return <section id={"item-"+task.id}>
    <small>{task.exam_kind==="test"?"Kiểm tra":"Thi"} · {task.type==="essay"?"Tự luận":"Trắc nghiệm"} · {task.duration_minutes} phút</small>
    <h2>{task.title}</h2>
    <p>Mở: {date(task.opens_at!)} · Đóng: {date(task.due_date)}</p>
    {result ? <>
      <strong>Đã nộp · {result.score==null?"Chờ giáo viên chấm":result.score+"/10"}</strong>
      <p>{result.ai_feedback}</p>
      <SubmissionContent submission={result}/>
    </> : waiting ? <p className="mt-2 font-semibold">Mở đề sau {clock(Math.ceil((start-now)/1000))}</p>
      : !left ? <p className="text-red-700">Đã hết giờ làm bài.</p>
      : <>
        <div className={"my-3 rounded-lg p-3 font-semibold tabular-nums "+(left<=300?"bg-red-50 text-red-800":"bg-blue-50 text-blue-900")}>
          Còn {clock(left)} · Hãy nộp bài trước khi hết giờ.
        </div>
        {paper.length ? <>
          {task.type==="essay" && <p className="whitespace-pre-wrap">{paper[0].content}</p>}
          <SubmitWork assignment={task.id} essay={task.type==="essay"} paper={paper}/>
        </> : <button disabled={loading} onClick={enter}>{loading?"Đang mở đề…":"Vào làm bài"}</button>}
      </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
