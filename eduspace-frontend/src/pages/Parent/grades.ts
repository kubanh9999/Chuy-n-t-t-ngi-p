import { subjectsFor, type Data } from "../../components/desk";

export const levels = [
  { min: 8, label: "Giỏi", color: "#08765b" },
  { min: 6.5, label: "Khá", color: "#1a62be" },
  { min: 5, label: "Trung bình", color: "#995607" },
  { min: 0, label: "Yếu", color: "#be3643" },
  { min: -1, label: "Chưa có điểm", color: "#596d83" },
];

export function rating(score: number | null) {
  const value = score === null ? -1 : Math.round(score * 100) / 100;
  return levels.find(l => value >= l.min)!;
}

export function displayScore(score: number | null) {
  return score === null ? "—" : score.toLocaleString("vi-VN", {minimumFractionDigits: 1, maximumFractionDigits: 2});
}

export function report(data: Data, student: string) {
  const joined = new Set(data["class-enrollments"]
    .filter(e => e.student === student && e.status === "active")
    .map(e => e.class_room));
  const rooms = data.classes.filter(c => joined.has(c.id))
    .sort((a,b) => (b.start_year??0)-(a.start_year??0) || (b.term??0)-(a.term??0));
  const submitted = new Map(data.submissions.filter(s => s.student === student)
    .map(s => [s.assignment, s]));
  const terms = new Map(rooms.map(c => [String(c.semester), c.semester_label || "Chưa xếp học kỳ"]));
  return Array.from(terms, ([id, label]) => {
    const classes = rooms.filter(c => String(c.semester) === id);
    const subjects = new Set(classes.flatMap(c => subjectsFor(data,c)));
    const rows = Array.from(subjects, subject => {
      const tasks = data.assignments.filter(a => classes.some(c => c.id === a.class_room && (a.subject || c.subject) === subject))
        .map(a => {
          const submission = submitted.get(a.id);
          const score = submission?.score == null ? null : Number(submission.score)*10/(Number(a.max_score)||10);
          return { a, submission, score };
        });
      const scores = tasks.flatMap(t => t.score === null ? [] : [t.score]);
      const sum = scores.reduce((x,y) => x+y,0);
      const average = scores.length ? sum/scores.length : null;

      return { subject, tasks, sum, average, count: scores.length, level:rating(average) };
    }).sort((a,b)=>a.subject.localeCompare(b.subject,"vi"));
    return {id,label,rows};
  });
}
