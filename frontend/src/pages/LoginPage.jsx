import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../services/api";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { getHomePath, saveAuthSession } from "../utils/authSession";

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const finishLogin = (data) => {
    saveAuthSession(data, remember);
    navigate(getHomePath(data.user.role));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      const response = await api.post("/login", form);
      finishLogin(response.data);
    } catch (error) {
      console.error(error);
      alert(error?.response?.data?.message || "Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = (error) => {
    console.error(error);
    alert(error?.response?.data?.message || "Đăng nhập Google thất bại.");
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="mb-2 md:hidden">
        <p className="text-lg font-semibold text-slate-900">Anna Hospital</p>
        <p className="text-sm text-slate-500">Chăm sóc sức khỏe dễ dàng hơn</p>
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

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Mật khẩu
        </label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            required
            value={form.password}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-10 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            placeholder="Nhập mật khẩu"
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 hover:text-slate-700"
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <label className="inline-flex select-none items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          Ghi nhớ đăng nhập
        </label>
        <button
          type="button"
          className="text-sm font-medium text-sky-600 hover:text-sky-700"
          onClick={() => alert("Chức năng quên mật khẩu sẽ được bổ sung sau.")}
        >
          Quên mật khẩu?
        </button>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
      >
        {loading ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-slate-400">hoặc</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <GoogleAuthButton
        text="signin_with"
        onAuthenticated={finishLogin}
        onError={handleGoogleError}
      />

      <p className="text-center text-xs text-slate-500">
        Chưa có tài khoản?{" "}
        <Link to="/register" className="font-medium text-sky-600">
          Đăng ký ngay
        </Link>
      </p>

      <p className="text-center text-[11px] leading-relaxed text-slate-400">
        Khi đăng nhập, bạn đồng ý với{" "}
        <span className="text-slate-500">Điều khoản</span> và{" "}
        <span className="text-slate-500">Chính sách bảo mật</span>.
      </p>
    </form>
  );
}
