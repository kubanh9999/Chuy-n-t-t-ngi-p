import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fields, subjectsFor, useDesk } from "../../components/desk";

const slots = ["07:00","07:50","08:55","09:45","10:35","11:25","13:00","13:50","14:55","15:45","16:35","17:25"].map((start,i)=>{
  const [hour,minute] = start.split(":").map(Number);
  const end = hour*60+minute+45;
  return {period:i+1,start,end:String(Math.floor(end/60)).padStart(2,"0")+":"+String(end%60).padStart(2,"0")};
});

function offset(day: string, n: number) {
  const d = new Date(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const display = (day: string) => day.split("-").reverse().join("/");
const monday = (day: string) => offset(day, -((new Date(day).getUTCDay() + 6) % 7));

export default function TeachingSchedule({manage=false}:{manage?:boolean}) {
  const navigate=useNavigate();
  const {data, run} = useDesk();
  const [today] = useState(() => new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Ho_Chi_Minh"}).format(new Date()));
  const [week, setWeek] = useState(() => monday(today));
  const [draft, setDraft] = useState<{day:string; room:string; period:number; id?:string} | null>(null);
  const days = Array.from({length:7}, (_,i) => offset(week,i));
  const [teacher,choose]=useState("");
  const ids=[...new Set(data.classes.map(c=>c.teacher))];
  const selected=ids.includes(teacher)?teacher:ids[0];
  const classes=data.classes.filter(c=>c.teacher===selected);
  const lessons = classes.flatMap(room => room.periods.map(t => ({...t,room})));
  const visible = lessons.filter(t => days.includes(t.day)).sort((a,b) => a.period-b.period);
  const room = data.classes.find(c => c.id === draft?.room);
  const editing = lessons.find(t => t.id === draft?.id);
  function start(day:string,period=1) {
    setDraft({day,period,room:classes[0].id});
    window.scrollTo(0,0);
  }
  const slot = slots[(draft?.period ?? 1)-1];
  const original = editing?.period === draft?.period ? editing : undefined;
  if (!data.classes.length) return <section>{manage?"Tạo lớp học trước khi xếp lịch.":"Bạn chưa được phân công lớp."}</section>;
  return <>
    {manage && <section><label>Giáo viên<select value={selected} onChange={e=>{choose(e.target.value);setDraft(null)}}>{ids.map(id=>{const t=data.users.find(u=>u.id===id);return <option key={id} value={id}>{t?.full_name} · {t?.email}</option>})}</select></label></section>}
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <small>{visible.length} tiết trong tuần</small>
          <h2>{display(week)} – {display(days[6])}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={()=>{setDraft(null);setWeek(offset(week,-7))}} aria-label="Tuần trước">←</button>
          <button onClick={()=>{setDraft(null);setWeek(monday(today))}}>Tuần này</button>
          <button onClick={()=>{setDraft(null);setWeek(offset(week,7))}} aria-label="Tuần sau">→</button>
          {manage && <button onClick={()=>start(days.includes(today)?today:week)}>+ Thêm tiết dạy</button>}
        </div>
      </div>
      {manage && draft && room && <form key={draft.id || draft.day} className="mt-4 border-t border-blue-100 pt-4"
        onSubmit={async e=>{
          const values=fields(e);
          if(await run("period",{...values,room:room.id,id:draft.id})){
            setWeek(monday(values.day));
            setDraft(null);
          }
        }}>
        <label>Lớp học
          <select disabled={!!editing} value={room.id} onChange={e=>setDraft({...draft,room:e.target.value})}>
            {classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.semester_label || c.subject}</option>)}
          </select>
        </label>
        <label>Ngày dạy<input name="day" type="date" required min="1900-01-01" max="9998-12-31" defaultValue={draft.day}/></label>
        <label>Tiết dạy
          <select name="period" value={draft.period} onChange={e=>setDraft({...draft,period:Number(e.target.value)})}>
            {Array.from({length:12},(_,i)=><option key={i} value={i+1}>Tiết {i+1}</option>)}
          </select>
        </label>
        <label>Bắt đầu<input key={"start"+draft.period} type="time" name="start_time" required defaultValue={original?.start_time || slot.start}/></label>
        <label>Kết thúc<input key={"end"+draft.period} type="time" name="end_time" required defaultValue={original?.end_time || slot.end}/></label>
        <label>Môn học
          <input key={room.id} name="subject" list="period-subjects" required maxLength={100} defaultValue={editing?.subject || room.subject}/>
          <datalist id="period-subjects">{subjectsFor(data,room).map(s=><option key={s} value={s}/>)}</datalist>
        </label>
        <label>Phòng học<input name="location" maxLength={80} defaultValue={editing?.location} placeholder="Ví dụ: A101"/></label>
        <button>Lưu tiết dạy</button>
        {editing && <>
          <button type="button" onClick={async ()=>{
            if(confirm("Hủy tiết "+editing.period+" của "+editing.room.name+" ngày "+display(editing.day)+" và thông báo cho học sinh?") &&
              await run("cancel-period",{room:editing.room.id,id:editing.id})) setDraft(null);
          }}>Hủy tiết</button>
        </>}
        <button type="button" onClick={()=>setDraft(null)}>Đóng</button>
      </form>}
    </section>
    <p className="text-sm text-slate-600">{manage?"Chọn ô trống để thêm tiết hoặc chọn tiết để chỉnh sửa.":"Phòng đào tạo quản lý lịch dạy. Chọn tiết để điểm danh."}</p>
    <section className="week-grid">
      <table aria-label="Lịch dạy theo ngày và tiết">
        <thead><tr><th scope="col">Tiết / Giờ</th>
          {days.map((day,i)=><th key={day} scope="col" className={day===today?"today":""}>
            {i===6?"Chủ nhật":"Thứ "+(i+2)}<br/>{display(day).slice(0,5)}
          </th>)}
        </tr></thead>
        <tbody>{slots.map(({period,start:from,end})=><tr key={period}>
          <th scope="row">Tiết {period}<small>{from}–{end}</small></th>
          {days.map(day=>{
            const t=visible.find(l=>l.day===day && l.period===period);
            return <td key={day} className={day===today?"today":""}>
              {t ? <button className="lesson" onClick={()=>{
                if(!manage) return navigate("?tab=attendance&lesson="+t.id);
                setDraft({day,period,room:t.room.id,id:t.id});
                window.scrollTo(0,0);
              }}>
                <strong>{t.room.name}</strong>
                <span>{t.subject}</span>
                <b>{t.start_time ? t.start_time+"–"+t.end_time : "Chưa có giờ"}</b>
                {t.location && <span>{t.location}</span>}
              </button> : manage && <button className="empty-slot" aria-label={"Thêm tiết "+period+" ngày "+display(day)} onClick={()=>start(day,period)}>+</button>}
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </section>
    {classes.some(c=>c.schedule) && <section>
      <h2>Ghi chú lịch học của lớp</h2>
      {classes.filter(c=>c.schedule).map(c=><p key={c.id}>{c.name} · {c.schedule}</p>)}
    </section>}
  </>;
}
