import { useState } from "react";
import { fields, useDesk, date } from "../../components/desk";

import { useAuthStore } from "../../store/authStore";

export default function AdminDashboard() {
  const { tab, data, run, name } = useDesk();
  const me = useAuthStore((s) => s.user);
  const [query, setQuery] = useState("");
  const role = (id: string) => data.roles.find((r) => r.id === id)?.name;
  const people = (kind: string) =>
    data.users
      .filter((u) => role(u.role)?.toLowerCase() === kind)
      .map((u) => (
        <option key={u.id} value={u.id}>
          {u.full_name} · {u.email}
        </option>
      ));
  if (tab === "Nhật ký")
    return (
      <>
        {data["audit-logs"]
          .slice()
          .reverse()
          .map((a) => (
            <section key={a.id}>
              <small>{date(a.created_at)}</small>
              {name(a.user)} · {a.action} · {a.resource_type}
            </section>
          ))}
      </>
    );
  if (tab === "Gia đình")
    return (
      <>
        <section>
          <h2>Liên kết phụ huynh và học sinh</h2>
          <form onSubmit={(e) => run("link", fields(e))}>
            <select name="parent" required>
              <option value="">Phụ huynh</option>
              {people("parent")}
            </select>
            <select name="student" required>
              <option value="">Học sinh</option>
              {people("student")}
            </select>
            <button>Liên kết</button>
          </form>
        </section>
        {data["parent-student-links"].map((l) => (
          <section key={l.id}>
            <h2>
              {name(l.parent)} → {name(l.student)}
            </h2>
            <button
              onClick={() =>
                confirm("Gỡ liên kết gia đình?") && run("unlink", { id: l.id })
              }
            >
              Gỡ liên kết
            </button>
          </section>
        ))}
      </>
    );
  const editor = (u?: (typeof data.users)[number]) => (
    <form
      onSubmit={async (e) => {
        const form = e.currentTarget;
        if (await run(u ? "edit-user" : "user", { ...fields(e), id: u?.id }))
          form.reset();
      }}
    >
      <input
        name="name"
        placeholder="Họ tên"
        defaultValue={u?.full_name}
        required
      />
      <input
        type="email"
        name="email"
        placeholder="Email"
        defaultValue={u?.email}
        required
      />
      {
        <select name="role" defaultValue={u?.role} required>
          <option value="">Vai trò</option>
          {data.roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      }
      <input
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        placeholder={u ? "Đổi mật khẩu (tùy chọn)" : "Mật khẩu từ 8 ký tự"}
        required={!u}
      />
      <button>{u ? "Lưu tài khoản" : "Tạo tài khoản"}</button>
    </form>
  );
  return (
    <>
      <section>
        <h2>
          {data.users.length} người dùng · {data.classes.length} lớp ·{" "}
          {data.assignments.length} bài tập
        </h2>
        <details>
          <summary>Thêm người dùng</summary>
          {editor()}
        </details>
      </section>
      <input
        placeholder="Tìm theo tên hoặc email"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {data.users
        .filter((u) =>
          (u.full_name + " " + u.email)
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .map((u) => (
          <section key={u.id}>
            <small>
              {role(u.role)} · {u.is_active ? "Đang hoạt động" : "Đã khóa"}
            </small>
            <h2>{u.full_name}</h2>
            <p>{u.email}</p>
            <details>
              <summary>Chỉnh sửa</summary>
              {editor(u)}
              {u.id !== me?.id && (
                <button
                  onClick={() =>
                    confirm("Thay đổi trạng thái tài khoản?") &&
                    run("toggle", { id: u.id })
                  }
                >
                  {u.is_active ? "Khóa tài khoản" : "Mở khóa"}
                </button>
              )}
            </details>
          </section>
        ))}
    </>
  );
}
