import { useCallback, useEffect, useRef, useState } from "react";
import { api, type User } from "../store/authStore";

type Peer = {id:string; name:string; teacher:boolean; unread:number};
type Room = {id:string; name:string; peers:Peer[]; group:string|null; unread:number};
export const count = (r:Room)=>r.peers.reduce((n,p)=>n+p.unread,r.unread);

export function useInbox(user:User|null, open:boolean) {
  const [snapshot,setSnapshot] = useState<{owner:string; rooms:Room[]}>();
  const [error,setError] = useState("");
  const version = useRef(0);
  const reload = useCallback(async()=>{
    if (!user || !["TEACHER","STUDENT"].includes(user.role)) return;
    const request=++version.current;
    try {
      const rooms:Room[]=await api("messages");
      if(request===version.current){
        setSnapshot({owner:user.id,rooms});
        setError("");
      }
    } catch {
      if(request===version.current) setError("Không tải được danh sách trò chuyện. Hãy thử tải lại.");
    }
  },[user]);
  useEffect(()=>{
    if (!user || !["TEACHER","STUDENT"].includes(user.role)) return;
    function check(){ if(!document.hidden) void reload(); }
    check();
    const timer=setInterval(check,open?6000:15000);
    document.addEventListener("visibilitychange",check);
    return ()=>{
      clearInterval(timer);
      document.removeEventListener("visibilitychange",check);
    };
  },[user,reload,open]);
  const rooms=snapshot && snapshot.owner===user?.id ? snapshot.rooms : undefined;
  return {rooms,error,reload,unread:rooms?.reduce((n,r)=>n+count(r),0)??0};
}
