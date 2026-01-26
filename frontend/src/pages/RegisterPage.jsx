// src/pages/RegisterPage.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
});

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      alert("Mật khẩu nhập lại không khớp");
      return;
    }

    try {
      setLoading(true);
      await api.post("/register", {
        fullName: form.fullName,
        email: form.email,
        password: form.password,
      });

      alert("Tạo tài khoản thành công. Vui lòng đăng nhập để tiếp tục.");
      navigate("/login");
    } catch (err) {
      console.error(err);
      alert("Đăng ký thất bại. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    // <AuthLayout
    //   brandName="Anna Clinic"
    //   brandDesc="Chăm sóc sức khỏe dễ dàng hơn mỗi ngày"
    //   logoText="A"
    //   title="Tạo tài khoản"
    //   subtitle="Đăng ký để bắt đầu trải nghiệm dịch vụ tại Anna Clinic."
    //   overlayClass="bg-black/20"
    // >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="md:hidden mb-2">
          <p className="font-semibold text-lg text-slate-900">Anna Clinic</p>
          <p className="text-sm text-slate-500">Chăm sóc sức khỏe dễ dàng hơn</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Họ và tên
          </label>
          <input
            type="text"
            name="fullName"
            required
            value={form.fullName}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            placeholder="Nguyễn Văn A"
            autoComplete="name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Email
          </label>
          <input
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            placeholder="emailcuaban@gmail.com"
            autoComplete="email"
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              placeholder="Tối thiểu 6 ký tự"
              autoComplete="new-password"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nhập lại mật khẩu
            </label>
            <input
              type="password"
              name="confirmPassword"
              required
              value={form.confirmPassword}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              // placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-sky-500 text-white py-2.5 text-sm font-semibold hover:bg-sky-600 disabled:opacity-60"
        >
          {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
        </button>

        <p className="text-xs text-center text-slate-500">
          Đã có tài khoản?{" "}
          <Link to="/login" className="text-sky-600 font-medium">
            Đăng nhập
          </Link>
        </p>

        <p className="text-[11px] text-center text-slate-400 leading-relaxed">
          Bằng việc đăng ký, bạn đồng ý với{" "}
          <span className="text-slate-500">Điều khoản</span> và{" "}
          <span className="text-slate-500">Chính sách bảo mật</span>.
        </p>
      </form>
    // </AuthLayout>
  );
}
