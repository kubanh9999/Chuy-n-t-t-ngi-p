import StudentNotifications from "./StudentNotifications";
import StudentExam from "./StudentExam";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, ClipboardList } from "lucide-react";
import {
  WrittenWork,
  SubmitWork,
  SubmissionContent,
} from "../../components/WrittenWork";
import TutorChat from "./TutorChat";
import { gradeLabel, subjectsFor } from "../../components/desk";
import { useEffect, useState } from "react";
import { useDesk, fields, date } from "../../components/desk";
import { Materials, Progress } from "../../components/DashboardLayout";
export default function StudentDashboard() {
  const { data, tab, name, run } = useDesk();
  const [now] = useState(() => Date.now());
  const [term, setTerm] = useState("");
  const [params, setParams] = useSearchParams();
  const target=params.get("item");
  useEffect(()=>{
    if(target)document.getElementById("item-"+target)?.scrollIntoView?.({block:"center"});
  },[target]);
  if (tab==="Thông báo") return <StudentNotifications/>;
  if (tab === "Tiến độ") return <Progress />;
  if (tab === "Chat với AI") return <TutorChat />;
  const room = data.classes.find((c) => c.id === params.get("class"));
  if (room) {
    const subjects=subjectsFor(data,room);
    const subject=params.get("subject");
    if(!subject||!subjects.includes(subject))return <div className="student-room">
      <button className="room-back" onClick={()=>setParams({})}><ArrowLeft size={16}/>Danh sách lớp học</button>
      <section><small>{gradeLabel(room)} · {subjects.length} môn học</small><h2>{room.name}</h2>
      <div className="flex flex-wrap gap-4 font-semibold">
        <Link to={"?tab=messages&room="+room.id+"&peer="+room.teacher}>Nhắn giáo viên</Link>
        <Link to={"?tab=messages&room="+room.id+"&peer=group"}>Nhóm chat lớp</Link>
      </div>
      {room.periods.map(t => <p key={t.id}>{t.day.split("-").reverse().join("/")} · Tiết {t.period} {t.start_time && "· "+t.start_time+"–"+t.end_time} · {t.subject} {t.location}</p>)}
      {room.schedule && <p>Lịch học: {room.schedule}</p>}
      <p>Chọn môn để xem đề bài, nộp bài và tải học liệu.</p></section>
      <div className="grid gap-3 sm:grid-cols-2">
      {subjects.map(s=>{
        const tasks=data.assignments.filter(a=>a.class_room===room.id&&a.subject===s)
        const materials=data["learning-materials"].filter(m=>m.class_room===room.id&&m.subject===s)
        return <section key={s} className="flex flex-col items-start gap-3">
          <BookOpen size={24} className="text-blue-600"/><h2>{s}</h2>
          <p>{tasks.filter(a=>!a.exam_kind).length} bài tập · {materials.length} học liệu · {tasks.filter(a=>a.exam_kind).length} đề kiểm tra / thi</p>
          <button className="inline-flex gap-2 items-center mt-auto" onClick={()=>setParams({class:room.id,subject:s})}>Vào môn học <ArrowRight size={16}/></button>
        </section>
      })}
      </div>
    </div>
    const tasks = data.assignments.filter(
      (a) => a.class_room === room.id && a.subject===subject,
    );
    const assignments=tasks.filter(a=>!a.exam_kind);
    const exams=tasks.filter(a=>a.exam_kind);
    const showExams=params.get("view")==="exams";
    const materialCount = data["learning-materials"].filter(
      (m) => m.class_room === room.id && m.subject===subject,
    ).length;
    const showMaterials = params.get("view") === "materials";
    return (
      <div key={room.id+subject} className="student-room">
        <button className="room-back" onClick={() => setParams({class:room.id})}>
          <ArrowLeft size={16} />
          Danh sách môn học
        </button>
        <section>
          <small>
            {gradeLabel(room)} · {room.name}
          </small>
          <h2>{subject}</h2>
          <p>{room.schedule || "Chưa xếp lịch"}</p>
          <div
            className="room-switch"
            role="group"
            aria-label="Nội dung lớp học"
          >
            <button
              aria-pressed={!showMaterials && !showExams}
              onClick={() => setParams({ class: room.id, subject }, { replace: true })}
            >
              <ClipboardList size={18} />
              Bài tập ({assignments.length})
            </button>
            <button
              aria-pressed={showMaterials}
              onClick={() =>
                setParams(
                  { class: room.id, subject, view: "materials" },
                  { replace: true },
                )
              }
            >
              <BookOpen size={18} />
              Học liệu ({materialCount})
            </button>
            <button aria-pressed={showExams} onClick={()=>setParams({class:room.id,subject,view:"exams"},{replace:true})}>
              Kiểm tra & Thi ({exams.length})
            </button>
          </div>
        </section>
        {showExams && (exams.length ? exams.map(a=><StudentExam key={a.id} task={a}/>) : <section>Chưa có lịch kiểm tra hoặc thi.</section>)}
        <div hidden={showMaterials || showExams}>
          {!assignments.length && <section>Chưa có bài tập.</section>}
          {assignments.map((a) => {
            const result = data.submissions.find((s) => s.assignment === a.id);
            const closed = !!a.due_date && Date.parse(a.due_date) <= now;
            const essay = a.type === "essay";
            return (
              <section key={a.id} id={"item-"+a.id}>
                <div className="flex items-center justify-between mb-2">
                  <b className="text-sm">{essay ? "Tự luận" : "Trắc nghiệm"}</b>
                  <span
                    className={
                      "px-3 py-1 text-xs rounded-full font-semibold " +
                      (result
                        ? "text-green-800 bg-green-50"
                        : closed
                          ? "text-slate-600 bg-slate-100"
                          : "text-amber-900 bg-amber-50")
                    }
                  >
                    {result ? "Đã nộp" : closed ? "Quá hạn" : "Chưa nộp"}
                  </span>
                </div>
                <small>
                  {name(a.class_room)} · Hạn {date(a.due_date)}
                </small>
                <h2>{a.title}</h2>
                {a.type === "essay" && (
                  <WrittenWork assignment={a.id} submission={result} />
                )}
                {result ? (
                  <div className="border-t border-slate-200 pt-4">
                    <b className="text-blue-800">Bài nộp của em</b>
                    <small>Đã nộp lúc {date(result.submitted_at)}</small>
                    {!essay && (
                      <>
                        {data.questions
                          .filter((q) => q.assignment === a.id)
                          .map((q, i) => {
                            const answer =
                              result.answers_json?.[q.id] ??
                              result.answers_json?.["q" + (i + 1)];
                            return (
                              <div key={q.id} className="my-3">
                                <b>
                                  {i + 1}. {q.content}
                                </b>
                                <p>
                                  Đã chọn:{" "}
                                  {answer
                                    ? answer +
                                      ". " +
                                      (q.options_json?.[answer] || "")
                                    : "—"}
                                </p>
                              </div>
                            );
                          })}
                        <SubmissionContent submission={result} />
                      </>
                    )}
                    <strong>
                      {result.score == null
                        ? "Chờ giáo viên chấm"
                        : result.score + "/10"}
                    </strong>
                    <p>{result.ai_feedback}</p>
                  </div>
                ) : closed ? (
                  <p>Đã hết hạn nộp bài.</p>
                ) : (
                  <SubmitWork assignment={a.id} essay={essay} />
                )}
              </section>
            );
          })}
        </div>
        {showMaterials && <Materials roomId={room.id} subject={subject} />}
      </div>
    );
  }
  const rooms = data.classes.filter(c => !term || String(c.term) === term);
  return (
    <>
      <section>
        <h2>Tham gia lớp học</h2>
        <form
          onSubmit={async (e) => {
            const f = e.currentTarget;
            if (await run("join", fields(e))) {
              f.reset();
              setTerm("");
            }
          }}
        >
          <input name="code" placeholder="Mã lớp từ giáo viên" required />
          <button>Tham gia</button>
        </form>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong aria-live="polite">Lớp của tôi ({rooms.length})</strong>
        <label className="flex items-center gap-3 text-sm font-medium">
          <span className="whitespace-nowrap">Học kỳ</span>
          <select aria-label="Lọc theo học kỳ" value={term} onChange={e => setTerm(e.target.value)}>
            <option value="">Tất cả học kỳ</option>
            <option value="1">Học kỳ 1</option>
            <option value="2">Học kỳ 2</option>
            <option value="4">Kỳ ngoại khóa</option>
            {data.classes.some(c => c.term === 3) && <option value="3">Học kỳ hè</option>}
            {data.classes.some(c => c.term == null) && <option value="null">Chưa xếp học kỳ</option>}
          </select>
        </label>
      </div>
      {!rooms.length && <section>
        {term ? "Bạn chưa có lớp nào trong kỳ này." : "Bạn chưa tham gia lớp nào."}
        {term && <button className="ml-3" onClick={() => setTerm("")}>Xem tất cả lớp</button>}
      </section>}
      {rooms.sort((a,b)=>(a.grade??99)-(b.grade??99)).map((c) => (
        <section key={c.id} className="student-class-card">
          <small>
            {gradeLabel(c)} · {subjectsFor(data,c).join(", ")} · {c.schedule || "Chưa xếp lịch"}
          </small>
          <h2><Link to={"?class=" + c.id}>{c.name}</Link></h2>
          <p>
            {data.assignments.filter(a => a.class_room === c.id).length} bài tập ·{" "}
            {data["learning-materials"].filter(m => m.class_room === c.id).length} học liệu
          </p>
        </section>
      ))}
    </>
  );
}
