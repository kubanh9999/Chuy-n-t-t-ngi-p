import { useState } from "react";
import { useDesk, fields, date } from "../../components/desk";
import { Materials, Progress } from "../../components/DashboardLayout";
export default function StudentDashboard() {
  const { data, tab, name, run } = useDesk();
  const [now] = useState(() => Date.now());
  const [room, setRoom] = useState("");
  if (tab === "Học liệu") return <Materials />;
  if (tab === "Tiến độ") return <Progress />;
  if (tab === "Gia sư") {
    const sessions = data["ai-chat-sessions"].filter(
      (s) => s.class_room === room,
    );
    return (
      <>
        <section>
          <h2>
            {data.ai_enabled
              ? "Gia sư AI · Hỏi đáp theo học liệu"
              : "Tra cứu học liệu theo từ khóa"}
          </h2>
          <select value={room} onChange={(e) => setRoom(e.target.value)}>
            <option value="">Chọn lớp</option>
            {data.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </section>
        {data["ai-chat-messages"]
          .filter((m) => sessions.some((s) => s.id === m.session))
          .map((m) => (
            <section key={m.id}>
              <small>
                {m.sender_role === "student" ? "Bạn" : "Học liệu"} ·{" "}
                {date(m.created_at)}
              </small>
              <p className="whitespace-pre-wrap">{m.content}</p>
              <small>
                {m.cited_chunks_json
                  ?.filter((v) => typeof v === "string")
                  .join(" · ")}
              </small>
            </section>
          ))}
        {room && (
          <section>
            <form
              onSubmit={async (e) => {
                const f = e.currentTarget;
                if (await run("ask", { ...fields(e), room })) f.reset();
              }}
            >
              <textarea
                name="message"
                placeholder="Nhập câu hỏi về bài học"
                required
              />
              <button>Gửi</button>
            </form>
          </section>
        )}
      </>
    );
  }
  if (tab === "Bài tập")
    return (
      <>
        {!data.assignments.length && <section>Chưa có bài tập.</section>}
        {data.assignments.map((a) => {
          const result = data.submissions.find((s) => s.assignment === a.id);
          return (
            <section key={a.id}>
              <small>
                {name(a.class_room)} · Hạn {date(a.due_date)}
              </small>
              <h2>{a.title}</h2>
              {result ? (
                <p>
                  <strong>{result.score}/10</strong> · {result.ai_feedback}
                </p>
              ) : a.due_date && Date.parse(a.due_date) <= now ? (
                "Đã hết hạn"
              ) : (
                <form
                  onSubmit={(e) => {
                    const answers = fields(e);
                    if (confirm("Nộp bài? Mỗi bài chỉ được nộp một lần."))
                      void run("submit", { id: a.id, answers });
                  }}
                >
                  {data.questions
                    .filter((q) => q.assignment === a.id)
                    .map((q, i) => (
                      <div key={q.id} className="w-full">
                        <b>
                          {i + 1}. {q.content}
                        </b>
                        {Object.entries(q.options_json || {}).map(([k, v]) => (
                          <label className="block py-2" key={k}>
                            <input
                              type="radio"
                              name={q.id}
                              value={k}
                              required
                            />{" "}
                            {k}. {v}
                          </label>
                        ))}
                      </div>
                    ))}
                  <button>Nộp bài</button>
                </form>
              )}
            </section>
          );
        })}
      </>
    );
  return (
    <>
      <section>
        <h2>Tham gia lớp học</h2>
        <form
          onSubmit={async (e) => {
            const f = e.currentTarget;
            if (await run("join", fields(e))) f.reset();
          }}
        >
          <input name="code" placeholder="Mã lớp từ giáo viên" required />
          <button>Tham gia</button>
        </form>
      </section>
      {data.classes.map((c) => (
        <section key={c.id}>
          <small>
            {c.subject} · {c.schedule || "Chưa xếp lịch"}
          </small>
          <h2>{c.name}</h2>
          {data.assignments.filter((a) => a.class_room === c.id).length} bài tập
        </section>
      ))}
    </>
  );
}
