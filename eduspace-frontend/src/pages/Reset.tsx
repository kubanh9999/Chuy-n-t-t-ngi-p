import { useState } from "react";
import { Link } from "react-router-dom";
import { api, restore } from "../store/authStore";

export default function Reset() {
  const token = new URLSearchParams(location.search).get("token");
  const [status, setStatus] = useState("");
  return (
    <main className="bg-sky-50 min-h-screen grid place-items-center p-4">
      <form
        className="rounded-2xl bg-white p-8 w-full max-w-md space-y-5 shadow-lg"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          try {
            await restore();
            setStatus((await api("reset", { ...data, token })).detail);
          } catch (e) {
            setStatus((e as Error).message);
          }
        }}
      >
        <h1 className="text-2xl font-bold text-blue-950">Đặt lại mật khẩu</h1>
        <input
          className="border rounded-lg w-full p-3"
          required
          name={token ? "password" : "email"}
          type={token ? "password" : "email"}
          minLength={token ? 8 : 1}
          placeholder={token ? "Mật khẩu mới từ 8 ký tự" : "Email tài khoản"}
        />
        <button className="bg-blue-600 text-white p-3 rounded-lg w-full">
          {token ? "Lưu mật khẩu" : "Gửi liên kết qua email"}
        </button>
        <p role="status">{status}</p>
        <Link className="text-blue-700" to="/login">
          Quay lại đăng nhập
        </Link>
      </form>
    </main>
  );
}
