import type { FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
type Row = {
  id: string;
  school: string;
  submitted: boolean;
  phone: string;
  note: string;
  name: string;
  full_name: string;
  education_code: string;
  role: string;
  email: string;
  is_active: boolean;
  student: string;
  student_id: string;
  parent: string;
  class_room: string;
  subject: string;
  teacher: string;
  grade: number | null;
  semester: number | null;
  semester_label: string | null;
  term: number | null;
  start_year: number | null;
  school_level: string;
  schedule: string;
  periods: {id:string; day:string; period:number; attendance:Record<string,string>|null; attendance_notes:Record<string,string>|null; start_time:string|null; end_time:string|null; subject:string; location:string}[];
  join_code: string;
  title: string;
  type: string;
  submitted_at: string;
  content_url: string | null;
  assignment: string;
  due_date: string;
  exam_kind: "" | "test" | "exam";
  opens_at: string | null;
  duration_minutes: number;
  position: number;
  options_json: Record<string, string>;
  content: string;
  max_score: string;
  score: string | null;
  ai_feedback: string;
  answers_json: Record<string, string>;
  avg_score: string;
  submission_rate: string;
  risk_level: string;
  file_url: string;
  status: string;
  message: string;
  alert_type: string;
  target_id: string | null;
  is_read: boolean;
  session: string;
  sender_role: string;
  cited_chunks_json: unknown[];
  action: string;
  user: string;
  created_at: string;
  resource_id?: string;
  resource_type: string;
  correct_answer: string;
};
export type Data = Record<string, Row[]> & { ai_enabled: boolean };
type Context = {
  data: Data;
  tab: string;
  run: (op: string, body: unknown) => Promise<boolean>;
  name: (id: string) => string;
};
export const useDesk = () => useOutletContext<Context>();
export const fields = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<
    string,
    string
  >;
};
export const date = (s: string) =>
  s ? new Date(s).toLocaleString("vi-VN") : "Không giới hạn";

export const levels = [
  {name:"Tiểu học", grades:[1,2,3,4,5]},
  {name:"THCS", grades:[6,7,8,9]},
  {name:"THPT", grades:[10,11,12]},
];
export function gradeLabel(room: Pick<Row,"grade"|"school_level"|"semester_label">){
  return (room.grade ? room.school_level+" · Khối "+room.grade : "Chưa phân khối") + (room.semester_label ? " · "+room.semester_label : "");
}

export function subjectsFor(data:Data, room:Row){
 return Array.from(new Set([room.subject,...data.assignments.filter(a=>a.class_room===room.id).map(a=>a.subject),...data["learning-materials"].filter(m=>m.class_room===room.id).map(m=>m.subject)].filter(Boolean)))
}
