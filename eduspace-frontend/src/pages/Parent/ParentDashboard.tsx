import { useDesk, date } from "../../components/desk";
import { Progress } from "../../components/DashboardLayout";
export default function ParentDashboard() {
  const { tab, data, name, run } = useDesk();
  if (tab === "Tiến độ") return <Progress />;
  if (tab === "Thông báo")
    return (
      <>
        {!data["alerts-notifications"].length && (
          <section>Không có thông báo.</section>
        )}
        {data["alerts-notifications"]
          .slice()
          .reverse()
          .map((a) => (
            <section key={a.id}>
              <small>{date(a.created_at)}</small>
              <h2>{a.message}</h2>
              {a.is_read ? (
                "Đã đọc"
              ) : (
                <button onClick={() => run("read", { id: a.id })}>
                  Đánh dấu đã đọc
                </button>
              )}
            </section>
          ))}
      </>
    );
  return (
    <>
      {!data.submissions.length && <section>Chưa có bài nộp.</section>}
      {data.submissions.map((s) => (
        <section key={s.id}>
          <small>{name(s.student)}</small>
          <h2>{data.assignments.find((a) => a.id === s.assignment)?.title}</h2>
          <strong>{s.score}/10</strong> · {s.ai_feedback}
        </section>
      ))}
    </>
  );
}
