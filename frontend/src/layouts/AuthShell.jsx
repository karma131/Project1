// src/layouts/AuthShell.jsx
import { Outlet, useLocation } from "react-router-dom";
import AuthLayout from "./AuthLayout";

const META = {
  "/login": {
    title: "Chào mừng quay lại",
    subtitle: "Đăng nhập để tiếp tục trải nghiệm các dịch vụ của Anna Hospital.",
  },
  "/register": {
    title: "Tạo tài khoản",
    subtitle: "Đăng ký để bắt đầu trải nghiệm dịch vụ tại Anna Hospital.",
  },
};

export default function AuthShell() {
  const { pathname } = useLocation();
  const meta = META[pathname] || META["/login"];

  return (
    <AuthLayout
      brandName="Anna Hospital"
      brandDesc="Chăm sóc sức khỏe dễ dàng hơn mỗi ngày"
      logoText="A"
      overlayClass="bg-black/30"
      title={meta.title}
      subtitle={meta.subtitle}
    >
      <Outlet />
    </AuthLayout>
  );
}
