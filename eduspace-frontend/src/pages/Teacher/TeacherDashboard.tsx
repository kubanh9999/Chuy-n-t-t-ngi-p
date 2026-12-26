import { useState } from "react";
import { useDesk, fields, date } from "../../components/desk";
import { Progress, Materials, Rooms } from "../../components/DashboardLayout";

export default function TeacherDashboard() {
  const { data, tab, run, name } = useDesk();
  const [count, setCount] = useState(1);
  const [ai, setAI] = useState(false);
  if (tab === "Tiến độ") return <Progress />;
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
            <Rooms />
            <input name="title" placeholder="Tên tài liệu" required />
            <input name="file" type="file" accept=".pdf,.txt" required />
            <button>Tải lên</button>
          </form>
        </section>
        <Materials />
      </>
    );
  if (tab === "Chấm bài")
    return (
      <>
        {!data.submissions.length && <section>Chưa có bài nộp.</section>}
        {data.submissions.map((s) => (
          <section key={s.id}>
            <small>{name(s.student)}</small>
            <h2>
              {data.assignments.find((a) => a.id === s.assignment)?.title} ·{" "}
              {s.score}/10
            </h2>
            {data.questions
              .filter((q) => q.assignment === s.assignment)
              .map((q) => (
                <p key={q.id}>
                  {q.content} · Đã chọn {s.answers_json?.[q.id] || "—"} · Đúng{" "}
                  {q.correct_answer}
                </p>
              ))}
            {data.ai_enabled && (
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
              onSubmit={(e) => run("grade", { ...fields(e), id: s.id })}
            >
              <input
                name="score"
                aria-label="Điểm"
                type="number"
                min="0"
                max="10"
                step=".01"
                defaultValue={s.score}
                required
              />
              <textarea
                name="feedback"
                placeholder="Nhận xét"
                required
                defaultValue={s.ai_feedback}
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
          <h2>Giao bài trắc nghiệm</h2>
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
            <Rooms />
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
        </section>
        {data.assignments.map((a) => (
          <section key={a.id}>
            <small>
              {name(a.class_room)} · Hạn {date(a.due_date)}
            </small>
            <h2>{a.title}</h2>
            {data.questions
              .filter((q) => q.assignment === a.id)
              .map((q) => (
                <p key={q.id}>
                  {q.content} · {q.correct_answer}.{" "}
                  {q.options_json?.[q.correct_answer]}
                </p>
              ))}
          </section>
        ))}
      </>
    );
  const editor = (c?: (typeof data.classes)[number]) => (
    <form
      onSubmit={async (e) => {
        const form = e.currentTarget;
        if (
          await run(c ? "edit-class" : "class", { ...fields(e), room: c?.id })
        )
          form.reset();
      }}
    >
      <input
        name="name"
        defaultValue={c?.name}
        placeholder="Tên lớp"
        required
      />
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
      <button>{c ? "Cập nhật" : "Tạo lớp"}</button>
    </form>
  );
  return (
    <>
      <section>
        <h2>Tạo lớp mới</h2>
        {editor()}
      </section>
      {data.classes.map((c) => (
        <section key={c.id}>
          <small>
            {c.subject} · {c.schedule || "Chưa xếp lịch"}
          </small>
          <h2>
            {c.name} · Mã {c.join_code}
          </h2>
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
      ))}
    </>
  );
}
