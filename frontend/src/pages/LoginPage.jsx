// src/pages/LoginPage.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import axios from "axios";
import { FiEye, FiEyeOff } from "react-icons/fi";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
});

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await api.post("/login", form);

      const { access_token, user } = res.data;
      if (!access_token || !user) {
        console.error("LOGIN RESPONSE INVALID:", res.data);
        throw new Error("Thiếu access_token hoặc user");
      }

      localStorage.setItem("access_token", access_token);
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("remember_login", remember ? "1" : "0");

      const role = user.role;
      if (role === "ADMIN") navigate("/admin/users");
      else if (role === "DOCTOR") navigate("/doctor/dashboard");
      else navigate("/patient/appointments");
    } catch (err) {
      console.error(err);
      alert("Đăng nhập thất bại. Vui lòng kiểm tra email và mật khẩu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    // <AuthLayout
    //   brandName="Anna Clinic"
    //   brandDesc="Chăm sóc sức khỏe dễ dàng hơn mỗi ngày"
    //   logoText="A"
    //   title="Chào mừng quay lại"
    //   subtitle="Đăng nhập để tiếp tục trải nghiệm các dịch vụ của Anna Clinic."
    //   overlayClass="bg-black/10"
    // >
      <form className="space-y-5" onSubmit={handleSubmit}>
        {/* Mobile header */}
        <div className="md:hidden mb-2">
          <p className="font-semibold text-lg text-slate-900">Anna Clinic</p>
          <p className="text-sm text-slate-500">Chăm sóc sức khỏe dễ dàng hơn</p>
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

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Mật khẩu
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
            />

            {/* FIX: button (không phải buttion) */}
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 hover:text-slate-700"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-slate-600 select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            Ghi nhớ đăng nhập
          </label>

          <button
            type="button"
            className="text-sm text-sky-600 hover:text-sky-700 font-medium"
            onClick={() => alert("Chức năng quên mật khẩu sẽ được bổ sung sau.")}
          >
            Quên mật khẩu?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-sky-500 text-white py-2.5 text-sm font-semibold hover:bg-sky-600 disabled:opacity-60"
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>

        <p className="text-xs text-center text-slate-500">
          Chưa có tài khoản?{" "}
          <Link to="/register" className="text-sky-600 font-medium">
            Đăng ký ngay
          </Link>
        </p>

        <p className="text-[11px] text-center text-slate-400 leading-relaxed">
          Khi đăng nhập, bạn đồng ý với{" "}
          <span className="text-slate-500">Điều khoản</span> và{" "}
          <span className="text-slate-500">Chính sách bảo mật</span>.
        </p>
      </form>
    // </AuthLayout>
  );
}
