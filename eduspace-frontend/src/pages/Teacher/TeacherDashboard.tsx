import Attendance from "./Attendance";
import ExamManager from "./ExamManager";
import TeachingSchedule from "./TeachingSchedule";
import { Link, useSearchParams } from "react-router-dom";
import { SemesterFilter, SemesterFields } from "../../components/Semester";
import { SubmissionContent } from "../../components/WrittenWork";
import { WrittenWork, EssayForm } from "../../components/WrittenWork";
import { useEffect, useState } from "react";
import {
  useDesk,
  fields,
  date,
  levels,
  subjectsFor,
  gradeLabel,
} from "../../components/desk";
import { Materials, RoomSubject } from "../../components/DashboardLayout";
import GradingProgress from "./GradingProgress";

export default function TeacherDashboard() {
  const { data, tab, run, name } = useDesk();
  const [semester,setSemester]=useState("");
  const [params,setParams] = useSearchParams();
  if (tab === "Điểm danh") return <Attendance />;
  if (tab === "Lịch dạy") return <TeachingSchedule />;
  if (tab === "Tiến độ") return <GradingProgress />;
  const c = data.classes.find(room => room.id === params.get("class"));
  const rooms=data.classes.filter(c=>!semester||String(c.semester)===semester);
  const editor = (c?: (typeof data.classes)[number]) => (
    <form key={c?.semester_label || "new"}
      onSubmit={async (e) => {
        const form = e.currentTarget;
        if (
          await run(c ? "edit-class" : "class", { ...fields(e), room: c?.id })
        )
          {
            if (!c) {
              form.reset();
              setParams({}, {replace:true});
            }
            setSemester("");
          }
      }}
    >
      <input
        name="name"
        defaultValue={c?.name}
        placeholder="Tên lớp"
        required
      />
      <select
        aria-label="Khối lớp"
        name="grade"
        defaultValue={c?.grade ?? ""}
        required
      >
        <option value="">Chọn cấp học và khối lớp</option>
        {levels.map((l) => (
          <optgroup key={l.name} label={l.name}>
            {l.grades.map((g) => (
              <option key={g} value={g}>
                {l.name} · Khối {g}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <input
        name="subject"
        defaultValue={c?.subject}
        placeholder="Môn học"
        required
      />
      <input
        name="schedule"
        placeholder="Lịch học · Thứ 2, 8h, phòng 101"
        maxLength={200}
        defaultValue={c?.schedule}
      />
      <SemesterFields room={c}/>
      <button>{c ? "Cập nhật" : "Tạo lớp"}</button>
    </form>
  );
  if (c) {
    const views = ["Thông tin lớp", "Học liệu", "Bài tập", "Chấm bài", "Kiểm tra & Thi"];
    const view = Number(params.get("view")) || 0;
    return <div className="student-room" key={c.id}>
      <button className="room-back" onClick={()=>setParams({})}>← Danh sách lớp học</button>
      <section>
        <small>{gradeLabel(c)} · Mã lớp {c.join_code}</small>
        <h2>{c.name}</h2>
        <Link className="font-semibold" to={"?tab=messages&room="+c.id+"&peer=group"}>Tin nhắn lớp →</Link>
        <p>{subjectsFor(data,c).join(", ")} · {c.schedule || "Chưa xếp lịch"}</p>
        <div className="room-switch">
          {views.map((label,i)=><button key={label} aria-pressed={view===i}
            onClick={()=>setParams({class:c.id, view:String(i)}, {replace:true})}>{label}</button>)}
        </div>
      </section>
      {view && views[view] ? <TeacherWork key={view} roomId={c.id} tab={views[view]} /> : (
        <section>
          <details>
            <summary>Chỉnh sửa lớp</summary>
            {editor(c)}
            <button
              onClick={() =>
                confirm("Xóa lớp trống?") && run("delete-class", { room: c.id })
              }
            >
              Xóa lớp trống
            </button>
          </details>
          <details className="my-3">
            <summary>Gửi thông báo cho lớp</summary>
            <form onSubmit={async e=>{
              const form=e.currentTarget;
              const values=fields(e);
              if(confirm("Gửi thông báo đến tất cả học sinh đang tham gia "+c.name+"?") && await run("announce",{room:c.id,message:values.message}))form.reset();
            }}>
              <textarea name="message" maxLength={1500} required placeholder="Nội dung nhắc nhở học sinh…" aria-label="Nội dung thông báo"/>
              <button>Gửi thông báo</button>
            </form>
          </details>
          <h2>Danh sách học sinh</h2>
          {data["class-enrollments"]
            .filter((l) => l.class_room === c.id)
            .map((l) => (
              <div
                className="flex justify-between items-center py-2"
                key={l.id}
              >
                {name(l.student)}
                {l.status !== "active" ? (
                  <button onClick={() => run("restore", { id: l.id })}>
                    Khôi phục
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      confirm("Xóa học sinh khỏi lớp?") &&
                      run("remove", { id: l.id })
                    }
                  >
                    Xóa khỏi lớp
                  </button>
                )}
              </div>
            ))}
        </section>
      )}
    </div>;
  }
  return (
    <>
      <section id="create-class" hidden={params.get("create") !== "1"}>
        <h2>Tạo lớp mới</h2>
        {editor()}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <b>Lớp học của tôi ({rooms.length})</b>
        <SemesterFilter value={semester} change={setSemester}/>
      </div>
      {!rooms.length && <section>Chưa có lớp học trong kỳ này.</section>}
      {rooms.map(c => {
        const assignments = data.assignments.filter(a => a.class_room === c.id && (!a.exam_kind || a.opens_at));
        const pending = data.submissions.filter(s => s.status !== "draft" && s.score == null && assignments.some(a => a.id === s.assignment));
        return <section key={c.id} className="student-class-card">
          <small>{gradeLabel(c)} · {subjectsFor(data,c).join(", ")} · {c.schedule || "Chưa xếp lịch"}</small>
          <h2><Link to={"?class=" + c.id}>{c.name}</Link></h2>
          <p>{data["learning-materials"].filter(m=>m.class_room===c.id).length} học liệu · {assignments.length} bài tập · {pending.length} bài chờ chấm</p>
        </section>
      })}
    </>
  );
}

function TeacherWork({roomId,tab}: {roomId:string;tab:string}) {
  const {data,name,run} = useDesk();
  const assignments = data.assignments.filter(a => a.class_room === roomId && (!a.exam_kind || tab==="Chấm bài"));
  const [params,setParams] = useSearchParams();
  const selected = tab === "Chấm bài" && assignments.find(a => a.id === params.get("task"));
  const submissionId = selected ? params.get("submission") : null;
  useEffect(()=>{
    if (submissionId) document.getElementById("grading-detail")?.scrollIntoView?.({block:"start"});
  },[submissionId]);
  const submissions = data.submissions.filter(s => s.status !== "draft" &&
    (!submissionId || s.id === submissionId) &&
    (selected ? s.assignment === selected.id : assignments.some(a => a.id === s.assignment)));
  const [essay, setEssay] = useState(true);
  const [count, setCount] = useState(1);
  const [ai, setAI] = useState(false);
  if (tab === "Kiểm tra & Thi") return <ExamManager roomId={roomId}/>;
  if (tab === "Học liệu")
    return (
      <>
        <section>
          <h2>Thêm tài liệu · PDF hoặc TXT, tối đa 5 MB</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget;
              if (await run("upload", new FormData(f))) f.reset();
            }}
          >
            <RoomSubject roomId={roomId} />
            <input name="title" placeholder="Tên tài liệu" required />
            <input name="file" type="file" accept=".pdf,.txt" required />
            <button>Tải lên</button>
          </form>
        </section>
        <Materials roomId={roomId} />
      </>
    );
  if (tab === "Chấm bài")
    return (
      <>
        {selected && submissionId ? <section id="grading-detail">
          <Link to={"?tab=4&room="+roomId+"&assignment="+selected.id}>← Danh sách học sinh của bài tập</Link>
        </section> : selected && <section>
          <h2>{selected.title}</h2>
          <p>{selected.subject} · {submissions.filter(s=>s.score == null).length} bài chờ chấm</p>
          <button className="notice-link" onClick={()=>setParams({class:roomId,view:"3"})}>Xem tất cả bài nộp của lớp</button>
        </section>}
        {!submissions.length && <section>Chưa có bài nộp.</section>}
        {submissions
          .slice()
          .sort((a, b) => Number(a.score != null) - Number(b.score != null))
          .map((s) => (
            <section key={s.id}>
              <small>
                {name(s.student)} · Nộp lúc {date(s.submitted_at)} ·{" "}
                {name(
                  assignments.find((a) => a.id === s.assignment)
                    ?.class_room || "",
                )}
              </small>
              <h2>
                {assignments.find((a) => a.id === s.assignment)?.title} ·{" "}
                {s.score == null ? "Chờ chấm" : s.score + "/10"}
              </h2>
              {assignments.find((a) => a.id === s.assignment)?.type ===
              "essay" ? (
                <WrittenWork assignment={s.assignment} submission={s} />
              ) : (
                data.questions
                  .filter((q) => q.assignment === s.assignment)
                  .map((q) => (
                    <p key={q.id}>
                      {q.content} · Đã chọn {s.answers_json?.[q.id] || "—"} ·
                      Đúng {q.correct_answer}
                    </p>
                  ))
              )}
              {assignments.find((a) => a.id === s.assignment)?.type !==
                "essay" && <SubmissionContent submission={s} />}
              {data.ai_enabled &&
                assignments.find((a) => a.id === s.assignment)?.type !==
                  "essay" && (
                  <button
                    onClick={() =>
                      confirm(
                        "Thay nhận xét hiện tại bằng nhận xét AI và hiển thị cho học sinh?",
                      ) && run("feedback", { id: s.id })
                    }
                  >
                    Nhận xét bằng AI
                  </button>
                )}
              <form
                key={s.ai_feedback}
                onSubmit={async (e) => {
                  const saved = await run("grade", { ...fields(e), id: s.id });
                  if (saved && submissionId === s.id) {
                    setParams({tab:"4", room:roomId, assignment:s.assignment}, {replace:true});
                    window.scrollTo(0, 0);
                  }
                }}
              >
                <input
                  name="score"
                  aria-label="Điểm"
                  type="number"
                  min="0"
                  max="10"
                  step=".01"
                  defaultValue={s.score ?? ""}
                  placeholder="Điểm / 10"
                  required
                />
                <textarea
                  name="feedback"
                  placeholder="Nhận xét"
                  required
                  defaultValue={s.ai_feedback ?? ""}
                />
                <button>Lưu điểm</button>
              </form>
            </section>
          ))}
      </>
    );
  if (tab === "Bài tập")
    return (
      <>
        <section>
          <h2>Giao bài tập</h2>
          <label>
            Hình thức bài tập
            <select
              className="ml-3"
              value={essay ? "essay" : "quiz"}
              onChange={(e) => setEssay(e.target.value === "essay")}
            >
              <option value="essay">Tự luận · Giáo viên chấm</option>
              <option value="quiz">Trắc nghiệm · Tự động chấm</option>
            </select>
          </label>
          {essay ? (
            <EssayForm roomId={roomId} />
          ) : (
            <>
              {data.ai_enabled && (
                <label>
                  <input
                    type="checkbox"
                    checked={ai}
                    onChange={(e) => setAI(e.target.checked)}
                  />{" "}
                  Sinh và giao ngay 5 câu từ học liệu bằng AI
                </label>
              )}
              <form
                onSubmit={async (e) => {
                  const form = e.currentTarget;
                  const f = fields(e);
                  const questions = Array.from({ length: count }, (_, i) =>
                    Object.fromEntries(
                      ["content", "A", "B", "C", "D", "answer"].map((k) => [
                        k,
                        f[k + i],
                      ]),
                    ),
                  );
                  if (
                    await run(ai ? "generate" : "quiz", {
                      room: f.room,
                      subject: f.subject,
                      title: f.title,
                      due: new Date(f.due).toISOString(),
                      questions,
                    })
                  ) {
                    form.reset();
                    setCount(1);
                  }
                }}
              >
                <RoomSubject roomId={roomId} />
                <input name="title" placeholder="Tên bài tập" required />
                <label>
                  Hạn nộp
                  <input type="datetime-local" name="due" required />
                </label>
                {!ai &&
                  Array.from({ length: count }, (_, i) => (
                    <div className="w-full space-y-2" key={i}>
                      <textarea
                        required
                        name={"content" + i}
                        placeholder={"Câu " + (i + 1)}
                      />
                      <div className="grid sm:grid-cols-2 gap-2">
                        {["A", "B", "C", "D"].map((k) => (
                          <input
                            key={k}
                            required
                            name={k + i}
                            placeholder={"Lựa chọn " + k}
                          />
                        ))}
                      </div>
                      <select required name={"answer" + i}>
                        <option value="">Đáp án đúng</option>
                        {["A", "B", "C", "D"].map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                {!ai && count < 50 && (
                  <button type="button" onClick={() => setCount(count + 1)}>
                    + Thêm câu
                  </button>
                )}
                {!ai && count > 1 && (
                  <button type="button" onClick={() => setCount(count - 1)}>
                    Bỏ câu cuối
                  </button>
                )}
                <button>Giao bài</button>
              </form>
            </>
          )}
        </section>
        {assignments.map((a) => (
          <section key={a.id}>
            <small>
              {name(a.class_room)} · {a.subject} · Hạn {date(a.due_date)}
            </small>
            <h2>{a.title}</h2>
            <small>
              {submissions.filter((s) => s.assignment === a.id).length} bài
              đã nộp
            </small>
            {a.type === "essay" ? (
              <WrittenWork assignment={a.id} />
            ) : (
              data.questions
                .filter((q) => q.assignment === a.id)
                .map((q) => (
                  <p key={q.id}>
                    {q.content} · {q.correct_answer}.{" "}
                    {q.options_json?.[q.correct_answer]}
                  </p>
                ))
            )}
          </section>
        ))}
      </>
    );
  return null;
}
