import { useState } from "react";
import { useDesk, type Data } from "./desk";

export function SemesterFields({room}:{room?:Data["classes"][number]}) {
  const [year] = useState(() => {
    const today = new Date();
    return today.getFullYear() - (today.getMonth() < 7 ? 1 : 0);
  });
  const years = new Set(Array.from({length:11}, (_,i)=>year+3-i));
  if(room?.start_year) years.add(room.start_year);
  return <fieldset className="w-full rounded-xl border border-blue-100 bg-blue-50/60 p-4">
    <legend className="px-2 font-semibold text-blue-900">Học kỳ của lớp</legend>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium">Năm học
        <select name="start_year" defaultValue={room?.start_year ?? year} required>
          {[...years].sort((a,b)=>b-a).map(y=><option key={y} value={y}>{y}–{y+1}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-medium">Học kỳ
        <select name="term" defaultValue={room?.term ?? ""} required>
          <option value="">Chọn học kỳ</option>
          <option value="1">Học kỳ I</option>
          <option value="2">Học kỳ II</option>
          <option value="3">Học kỳ hè</option>
          <option value="4">Kỳ ngoại khóa</option>
        </select>
      </label>
    </div>
    <small className="mt-2">Kỳ mới sẽ được tạo khi lưu lớp. Các lớp cùng năm học và học kỳ dùng chung một kỳ.</small>
  </fieldset>;
}

export function SemesterFilter({value,change}:{value:string;change:(v:string)=>void}){
  const {data}=useDesk();
  const terms = new Map(data.classes.filter(c=>c.semester)
    .sort((a,b)=>(b.start_year??0)-(a.start_year??0)||(a.term??0)-(b.term??0))
    .map(c=>[c.semester,c.semester_label]));
  return <label className="semester-filter-label">Học kỳ<select className="semester-filter" aria-label="Lọc theo học kỳ" value={value} onChange={e=>change(e.target.value)}>
    <option value="">Tất cả học kỳ</option>
    {[...terms].map(([id,label])=><option key={id} value={String(id)}>{label}</option>)}
    {data.classes.some(c=>!c.semester)&&<option value="null">Chưa xếp học kỳ</option>}
  </select></label>;
}
