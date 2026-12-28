import { useEffect, useRef, useState } from "react";
import { BookOpen, Bot, SendHorizontal, UserRound, MessagesSquare } from "lucide-react";
import { useDesk } from "../../components/desk";
import "./tutor.css";

export default function TutorChat() {
  const { data, run } = useDesk();
  const [chosen, setChosen] = useState("");
  const [drafts,setDrafts] = useState<Record<string,string>>({});
  const [pending,setPending] = useState("");
  const feed = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const room = data.classes.find(c=>c.id===chosen) ?? data.classes.find(c=>data["learning-materials"].some(m=>m.class_room===c.id)) ?? data.classes[0];
  const id=room?.id;
  const sessions = new Set(data["ai-chat-sessions"].filter(s=>s.class_room===id).map(s=>s.id));
  const messages=data["ai-chat-messages"].filter(m=>sessions.has(m.session));
  const hasMaterial=data.ai_enabled || data["learning-materials"].some(m=>m.class_room===id);
  const draft=drafts[id]||"";
  const last=messages.at(-1)?.id;
  useEffect(()=>{
    const el=feed.current;
    if(el) el.scrollTop=el.scrollHeight;
  },[id,last,pending]);
  if(!room) return <section>Hãy tham gia lớp học để bắt đầu trò chuyện.</section>;
  function write(text:string){
    setDrafts(prev=>({...prev,[id]:text}));
  }
  async function send(){
    const text=draft.trim();
    if(!text||pending||!hasMaterial)return;
    setPending(text);
    write("");
    const ok=await run("ask",{room:id,message:text});
    if(!ok)write(text);
    setPending("");
    requestAnimationFrame(()=>input.current?.focus());
  }
  const ai=data.ai_enabled;
  return <div className="tutor">
    <div className="tutor-top">
      <span className="tutor-avatar"><Bot size={23}/></span>
      <div><b>Gia sư EduSpace</b><small>{ai?"Trò chuyện theo lớp":"Chế độ học liệu · AI chưa kết nối"}</small></div>
      <select aria-label="Chọn lớp để hỏi bài" value={id} onChange={e=>setChosen(e.target.value)}>
        {data.classes.map(c=><option key={c.id} value={c.id}>{c.name}{c.semester_label&&" · "+c.semester_label}</option>)}
      </select>
    </div>
    <div className="tutor-feed" ref={feed} role="log" aria-label="Hội thoại theo lớp" aria-live="polite">
      {!messages.length&&!pending&&<div className="tutor-welcome">
        <MessagesSquare size={36}/>
        <h2>Chào bạn! Mình có thể giúp gì hôm nay?</h2>
        <p>Cuộc trò chuyện này dành cho lớp {room.name}.</p>
      </div>}
      {messages.map((m,i)=>{
        const mine=m.sender_role==="student";
        const date=new Date(m.created_at);
        const day=date.toLocaleDateString("vi-VN");
        const sources=m.cited_chunks_json?.filter(v=>typeof v==="string")||[];
        const excerpt=m.content.startsWith("Trích đoạn gần nhất theo từ khóa:");
        return <div key={m.id}>
          {(!i||new Date(messages[i-1].created_at).toLocaleDateString("vi-VN")!==day)&&<div className="tutor-day">{day}</div>}
          <div className={mine?"tutor-line mine":"tutor-line"}>
            <span className="tutor-avatar">{mine?<UserRound size={17}/>:<Bot size={19}/>}</span>
            <div><small>{mine?"Bạn":excerpt?"Trích từ học liệu":"Gia sư EduSpace"} · {date.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})}</small>
              <p>{excerpt?m.content.slice(m.content.indexOf("\n")+1):m.content}</p>
              {sources.length>0&&<details><summary><BookOpen size={14}/> Nguồn tham khảo ({sources.length})</summary>
                {sources.map((s,j)=><small key={j}>[{j+1}] {s}</small>)}</details>}
            </div>
          </div>
        </div>
      })}
      {pending&&<><div className="tutor-line mine"><div><p>{pending}</p></div></div>
        <div className="tutor-line"><span className="tutor-avatar"><Bot size={19}/></span><div><p>{ai?"Gia sư đang trả lời…":"Đang đọc học liệu…"}</p></div></div></>}
    </div>
    <div className="tutor-bottom">
      {!hasMaterial?<small>Lớp chưa có học liệu để hỏi đáp. Em có thể chọn lớp khác ở phía trên.</small>:
      !ai&&<small>Khi chưa có AI, tin nhắn trả về là đoạn trích từ tài liệu của lớp.</small>}
      <form onSubmit={e=>{e.preventDefault();void send()}}>
        <textarea ref={input} aria-label="Tin nhắn" placeholder="Nhắn cho gia sư…" rows={2} maxLength={1500} disabled={!hasMaterial}
          value={draft} onChange={e=>write(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send()}}}/>
        <button aria-label="Gửi tin nhắn" disabled={!hasMaterial||!draft.trim()||!!pending}><SendHorizontal size={19}/> Gửi</button>
      </form>
      <small>Enter để gửi · Shift + Enter để xuống dòng</small>
    </div>
  </div>
}
