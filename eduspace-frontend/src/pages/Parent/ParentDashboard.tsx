import GradeReport from "./GradeReport";
import { useDesk, date } from "../../components/desk";
import ParentProgress from "./ParentProgress";
export default function ParentDashboard() {
  const { tab, data, run } = useDesk();
  if (tab === "Tiến độ") return <ParentProgress />;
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
  return <GradeReport />;
}
