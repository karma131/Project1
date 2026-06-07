import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { getHomePath, saveAuthSession } from "../utils/authSession";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      alert("Mật khẩu nhập lại không khớp.");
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
    } catch (error) {
      console.error(error);
      alert(error?.response?.data?.message || "Đăng ký thất bại.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuthenticated = (data) => {
    saveAuthSession(data);
    navigate(getHomePath(data.user.role));
  };

  const handleGoogleError = (error) => {
    console.error(error);
    alert(error?.response?.data?.message || "Đăng ký bằng Google thất bại.");
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="mb-2 md:hidden">
        <p className="text-lg font-semibold text-slate-900">Anna Hospital</p>
        <p className="text-sm text-slate-500">Chăm sóc sức khỏe dễ dàng hơn</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Họ và tên
        </label>
        <input
          type="text"
          name="fullName"
          required
          value={form.fullName}
          onChange={handleChange}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
          placeholder="Nguyễn Văn A"
          autoComplete="name"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          type="email"
          name="email"
          required
          value={form.email}
          onChange={handleChange}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
          placeholder="emailcuaban@gmail.com"
          autoComplete="email"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Mật khẩu
          </label>
          <input
            type="password"
            name="password"
            required
            minLength={6}
            value={form.password}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            placeholder="Tối thiểu 6 ký tự"
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Nhập lại mật khẩu
          </label>
          <input
            type="password"
            name="confirmPassword"
            required
            minLength={6}
            value={form.confirmPassword}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            autoComplete="new-password"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
      >
        {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
      </button>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-slate-400">hoặc</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <GoogleAuthButton
        text="signup_with"
        onAuthenticated={handleGoogleAuthenticated}
        onError={handleGoogleError}
      />

      <p className="text-center text-xs text-slate-500">
        Đã có tài khoản?{" "}
        <Link to="/login" className="font-medium text-sky-600">
          Đăng nhập
        </Link>
      </p>

      <p className="text-center text-[11px] leading-relaxed text-slate-400">
        Bằng việc đăng ký, bạn đồng ý với{" "}
        <span className="text-slate-500">Điều khoản</span> và{" "}
        <span className="text-slate-500">Chính sách bảo mật</span>.
      </p>
    </form>
  );
}
