import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MessagesSquare, Users, Send } from "lucide-react";
import { api, type User } from "../store/authStore";
import "./messages.css";

import { count, type useInbox } from "./useInbox";

type Message = {id:number; name:string; sender:string; body:string; time:string};
type Page = {items:Message[]; more:boolean};

export function Messages({user,inbox}:{user:User;inbox:ReturnType<typeof useInbox>}) {
  const [params,setParams]=useSearchParams();
  const [search,setSearch]=useState("");
  const [creating,setCreating]=useState(false);
  const [error,setError]=useState("");
  const {rooms,reload}=inbox;
  if(inbox.error) return <p role="alert">{inbox.error}</p>;
  if(!rooms) return <p>Đang tải tin nhắn…</p>;
  if(!rooms.length) return <section>Bạn cần tham gia lớp để nhắn tin.</section>;
  const room=rooms.find(r=>r.id===params.get("room")) ?? (params.has("room")?undefined:rooms.find(r=>count(r)>0)??rooms[0]);
  const peer=params.get("peer");
  const group=peer==="group";
  const contact=room?.peers.find(p=>p.id===peer);
  const title=group?room?.group:contact?.name;
  function select(id:string,target=""){
    setSearch("");
    setError("");
    setParams({tab:"messages",room:id,...(target?{peer:target}:{})},{replace:true});
  }
  if(!room) return <section>Lớp không còn khả dụng. <button onClick={()=>select(rooms[0].id)}>Chọn lớp khác</button></section>;
  const people=room.peers.filter(p=>p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>Number(b.teacher)-Number(a.teacher)||b.unread-a.unread||a.name.localeCompare(b.name,"vi"));
  return <section className="messenger">
    <div className="contacts">
      <label>Lớp học
        <select value={room.id} onChange={e=>select(e.target.value)}>
          {rooms.map(r=><option key={r.id} value={r.id}>{r.name}{count(r)?" ("+count(r)+")":""}</option>)}
        </select>
      </label>
      <button aria-pressed={group} onClick={()=>select(room.id,"group")}>
        <Users size={20}/>{room.group || (user.role==="TEACHER"?"Tạo nhóm lớp":"Nhóm chat lớp")}
        {room.unread>0 && <b>{room.unread}</b>}
      </button>
      <label>Tin nhắn riêng
        <input type="search" value={search} placeholder="Tìm thành viên…" onChange={e=>setSearch(e.target.value)}/>
      </label>
      <div className="peer-list">
        {people.map(p=><button key={p.id} aria-pressed={peer===p.id} onClick={()=>select(room.id,p.id)}>
          <span>{p.name}<small>{p.teacher?"Giáo viên":"Học sinh"}</small></span>
          {p.unread>0 && <b>{p.unread}</b>}
        </button>)}
        {!people.length && <small>Không có thành viên phù hợp.</small>}
      </div>
    </div>
    {peer && title ? <Conversation key={room.id+peer} path={"messages/"+room.id+"/"+peer}
      title={title} subtitle={room.name+" · "+(group?(room.peers.length+1)+" thành viên":"Trò chuyện riêng")}
      user={user} reload={reload} back={()=>select(room.id)}/> :
      <div className="chat-placeholder">
        <MessagesSquare size={34}/>
        <h2>{room.name}</h2>
        {group && user.role==="TEACHER" ? <form key={room.id} onSubmit={async e=>{
          e.preventDefault();
          const name=new FormData(e.currentTarget).get("name");
          setCreating(true);
          try {
            await api("messages/"+room.id+"/group/create",{name});
            await reload();
          } catch(err){ setError((err as Error).message); }
          finally { setCreating(false); }
        }}>
          <p>Nhóm chung dành cho tất cả học sinh đang tham gia lớp. Thành viên mới có thể xem lịch sử nhóm.</p>
          <input aria-label="Tên nhóm" name="name" defaultValue={room.name.slice(0,100)} required maxLength={100}/>
          <button disabled={creating}>Tạo nhóm lớp</button>
          {error && <p role="alert">{error}</p>}
        </form> : <p>{group?"Giáo viên chưa tạo nhóm cho lớp này.":peer?"Thành viên không còn trong lớp.":"Chọn nhóm lớp hoặc một thành viên để nhắn tin."}</p>}
      </div>}
  </section>;
}

function merge(previous:Message[],items:Message[]) {
  const all=new Map(previous.map(m=>[m.id,m]));
  for(const m of items) all.set(m.id,m);
  return Array.from(all.values()).sort((a,b)=>a.id-b.id);
}

function Conversation({path,title,subtitle,user,reload,back}:{
  path:string;title:string;subtitle:string;user:User;reload:()=>Promise<void>;back:()=>void;
}) {
  const [messages,setMessages]=useState<Message[]>([]);
  const [more,setMore]=useState(false);
  const [loading,setLoading]=useState(true);
  const [older,setOlder]=useState(false);
  const [draft,setDraft]=useState("");
  const [sending,setSending]=useState(false);
  const [error,setError]=useState("");
  const [offline,setOffline]=useState(false);
  const log=useRef<HTMLDivElement>(null);
  const composer=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{
    const box=composer.current;
    const panel=box?.closest<HTMLElement>(".conversation");
    if(window.matchMedia?.("(pointer: fine)").matches) box?.focus({preventScroll:true});
    const viewport=window.visualViewport;
    if(!viewport || !panel) return;
    function fit(){
      if(!viewport || !panel) return;
      panel.style.setProperty("--chat-height",viewport.height+"px");
      panel.style.setProperty("--chat-top",viewport.offsetTop+"px");
    }
    fit();
    viewport.addEventListener("resize",fit);
    viewport.addEventListener("scroll",fit);
    return ()=>{
      viewport.removeEventListener("resize",fit);
      viewport.removeEventListener("scroll",fit);
    };
  },[]);
  const pinned=useRef(true);
  const last=messages.at(-1)?.id;
  useEffect(()=>{
    let stopped=false, busy=false, initial=true, read=0;
    async function check(){
      if(stopped||busy||document.hidden)return;
      busy=true;
      try {
        const page:Page=await api(path);
        if(stopped)return;
        setOffline(false);
        if(initial) setMore(page.more);
        initial=false;
        setMessages(old=>merge(old,page.items));
        const newest=page.items.at(-1)?.id;
        if(newest && newest>read && !document.hidden && pinned.current){
          await api(path,{read:newest});
          read=newest;
          if(!stopped) void reload();
        }
      } catch {
        if(!stopped) setOffline(true);
      } finally { busy=false; if(!stopped)setLoading(false); }
    }
    void check();
    const timer=setInterval(check,3000);
    document.addEventListener("visibilitychange",check);
    return ()=>{stopped=true;clearInterval(timer);document.removeEventListener("visibilitychange",check);};
  },[path,reload]);
  useEffect(()=>{
    if(log.current && pinned.current) log.current.scrollTop=log.current.scrollHeight;
  },[last]);
  return <div className="conversation">
    <div className="chat-title">
      <button className="chat-back" aria-label="Về danh sách trò chuyện" onClick={back}>←</button>
      <div><b>{title}</b><small>{subtitle}</small></div>
    </div>
    <div ref={log} className="chat-log" role="log" aria-label="Tin nhắn" onScroll={e=>{
      const el=e.currentTarget;
      pinned.current=el.scrollHeight-el.scrollTop-el.clientHeight<60;
    }}>
      {more && <button className="notice-link" disabled={older} onClick={async()=>{
        setOlder(true);
        try{
          const page:Page=await api(path+"/before/"+messages[0].id);
          setMore(page.more);
          setMessages(old=>merge(old,page.items));
        }catch(err){setError((err as Error).message);}
        finally{setOlder(false);}
      }}>Xem tin nhắn cũ hơn</button>}
      {loading ? <small>Đang tải…</small> : !messages.length && !offline && <small>Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.</small>}
      {messages.map(m=><article className={m.sender===user.id?"mine":""} key={m.id}>
        {m.sender!==user.id && <b>{m.name}</b>}
        <p>{m.body}</p>
        <time dateTime={m.time}>{new Date(m.time).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})}</time>
      </article>)}
    </div>
    {(offline||error) && <div className="problem" role="alert">{error||"Chưa cập nhật được tin nhắn. Đang thử lại…"}</div>}
    <form onSubmit={async e=>{
      e.preventDefault();
      if(sending||!draft.trim())return;
      setSending(true);
      setError("");
      try{
        const sent:Message=await api(path,{body:draft});
        pinned.current=true;
        setMessages(old=>merge(old,[sent]));
        setDraft("");
      }catch(err){setError((err as Error).message);}
      finally{setSending(false);}
    }}>
      <textarea ref={composer} rows={2} placeholder="Nhập tin nhắn…" aria-label="Nội dung tin nhắn" maxLength={4000}
        value={draft} readOnly={sending} onChange={e=>setDraft(e.target.value)}
        onKeyDown={e=>{
          if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}/>
      <button aria-label="Gửi tin nhắn" disabled={!draft.trim()||sending}><Send size={18}/></button>
    </form>
  </div>;
}
