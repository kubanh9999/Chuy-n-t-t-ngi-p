import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDesk } from "../../components/desk";

const options = [
  ["present","Có mặt","#087554"],
  ["late","Đi muộn","#975408"],
  ["excused","Vắng có phép","#185cb1"],
  ["absent","Vắng không phép","#b62331"],
];

export default function Attendance() {
  const {data} = useDesk();
  const [params,setParams] = useSearchParams();
  const [today] = useState(()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date()));
  const lessons = data.classes.flatMap(room=>room.periods.map(t=>({...t,room})))
    .sort((a,b)=>a.day.localeCompare(b.day)||a.period-b.period);
  const selected = lessons.find(t=>t.id===params.get("lesson"));
  const days = [...new Set(lessons.map(t=>t.day))];
  const day = selected?.day ?? days.filter(d=>d<=today).at(-1) ?? days[0];
  const daily = lessons.filter(t=>t.day===day);
  const current = selected ?? daily[0];
  if (!current) return <section>Chưa có tiết để điểm danh. <Link to="?tab=schedule">Mở lịch dạy</Link></section>;
  const choose = (lesson:string)=>setParams({tab:"attendance",lesson},{replace:true});
  return <>
    <section>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1">Ngày dạy
          <select value={day} onChange={e=>choose(lessons.find(t=>t.day===e.target.value)!.id)}>
            {days.map(d=><option key={d} value={d}>{d.split("-").reverse().join("/")}{d===today?" · Hôm nay":""}</option>)}
          </select>
        </label>
        <label className="grid gap-1 sm:col-span-2">Tiết dạy
          <select value={current.id} onChange={e=>choose(e.target.value)}>
            {daily.map(t=><option key={t.id} value={t.id}>Tiết {t.period} · {t.room.name} · {t.subject}{Object.keys(t.attendance??{}).length?" · Đã lưu":""}</option>)}
          </select>
        </label>
      </div>
    </section>
    <section>
      <small>Tiết {current.period} {current.start_time && "· "+current.start_time+"–"+current.end_time} · {current.subject} {current.location}</small>
      <h2>{current.room.name}</h2>
      <RollCall key={current.id} id={current.id} room={current.room.id} saved={current.attendance??{}} savedNotes={current.attendance_notes??{}}/>
    </section>
  </>;
}

function RollCall({id,room,saved,savedNotes}:{id:string;room:string;saved:Record<string,string>;savedNotes:Record<string,string>}) {
  const {data,run,name} = useDesk();
  const [changes,setChanges] = useState<Record<string,string>>({});
  const [notes,setNotes] = useState<Record<string,string>>({});
  const roster = data["class-enrollments"].filter(e=>e.class_room===room && e.status==="active");
  if (!roster.length) return <p>Lớp chưa có học sinh.</p>;
  const marks = Object.fromEntries(roster.map(({student})=>[student,changes[student]??saved[student]??""]));
  const remaining = Object.values(marks).filter(v=>!v).length;
  const dirty = roster.some(({student})=>marks[student] !== (saved[student]??"") ||
    (notes[student] ?? savedNotes[student] ?? "").trim() !== (savedNotes[student] ?? ""));
  return <>
    <div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {options.map(([key,label,color])=><div key={key} className="flex flex-wrap items-center justify-center gap-x-2 rounded-lg bg-slate-50 px-2 py-1.5">
        <small>{label}</small>
        <strong style={{color}}>{Object.values(marks).filter(v=>v===key).length}</strong>
      </div>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <b>Sĩ số: {roster.length}</b>
      {!!remaining && <button className="notice-link" onClick={()=>setChanges(Object.fromEntries(
        roster.map(({student})=>[student,marks[student] || "present"])
      ))}>Đánh dấu có mặt cho {remaining} học sinh còn lại</button>}
    </div>
    <div className="my-2 overflow-x-auto">
      <table className="roll-call w-full text-left text-sm">
        <thead className="bg-slate-50"><tr><th className="p-3">Học sinh</th><th className="p-3"><span className="mark-heading">Trạng thái và ghi chú</span></th></tr></thead>
        <tbody>{roster.map(({student})=><tr key={student} className="border-b border-slate-100">
          <td className="min-w-40 p-3">{name(student)}<small>{data.users.find(u=>u.id===student)?.email}</small></td>
          <td className="p-3">
            <div className="mark-buttons" role="group" aria-label={"Điểm danh "+name(student)}>
              {options.map(([key,label,color])=>{
                const checked = marks[student]===key;
                return <button key={key} type="button" aria-pressed={checked}
                  style={{borderColor:color, color:checked?"white":color, background:checked?color:"white"}}
                  onClick={()=>setChanges({...changes,[student]:key})}>
                  {checked && <span aria-hidden>✓ </span>}{label}
                </button>;
              })}
            </div>
            <input className="w-full" type="text" maxLength={500}
              aria-label={"Ghi chú cho "+name(student)} placeholder="Ghi chú (không bắt buộc)"
              value={notes[student]??savedNotes[student]??""}
              onChange={e=>setNotes({...notes,[student]:e.target.value})}/>
          </td>
        </tr>)}</tbody>
      </table>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <small aria-live="polite">{remaining ? "Còn "+remaining+" học sinh chưa điểm danh" : dirty ? "Có thay đổi chưa lưu" : "Đã lưu điểm danh"}</small>
      <button disabled={!!remaining || !dirty} onClick={async()=>{
        if(await run("attendance",{id,marks,notes})) {
          setChanges({});
          setNotes({});
        }
      }}>Lưu điểm danh</button>
    </div>
  </>;
}
