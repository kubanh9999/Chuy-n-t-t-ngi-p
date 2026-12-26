import type { FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
type Row = {
  id: string;
  name: string;
  full_name: string;
  role: string;
  email: string;
  is_active: boolean;
  student: string;
  parent: string;
  class_room: string;
  subject: string;
  schedule: string;
  join_code: string;
  title: string;
  assignment: string;
  due_date: string;
  options_json: Record<string, string>;
  content: string;
  score: string;
  ai_feedback: string;
  answers_json: Record<string, string>;
  avg_score: string;
  submission_rate: string;
  risk_level: string;
  file_url: string;
  status: string;
  message: string;
  is_read: boolean;
  session: string;
  sender_role: string;
  cited_chunks_json: unknown[];
  action: string;
  user: string;
  created_at: string;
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
