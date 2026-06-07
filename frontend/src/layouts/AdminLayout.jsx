import {
  FiActivity,
  FiBarChart2,
  FiCalendar,
  FiCreditCard,
  FiDollarSign,
  FiGrid,
  FiSettings,
  FiUserPlus,
  FiUsers,
} from "react-icons/fi";
import RoleLayout from "./RoleLayout";

const MENUS = [
  { icon: FiUsers, label: "Quản lý người dùng", path: "/admin/users" },
  { icon: FiCalendar, label: "Quản lý lịch", path: "/admin/schedules" },
  { icon: FiDollarSign, label: "Quản lý hóa đơn", path: "/admin/invoices" },
  { icon: FiCreditCard, label: "Quản lý thanh toán", path: "/admin/payments" },
  { icon: FiActivity, label: "Quản lý dịch vụ", path: "/admin/services" },
  { icon: FiGrid, label: "Khoa phòng / giường", path: "/admin/hospital" },
  { icon: FiUserPlus, label: "Nhập viện", path: "/admin/admissions" },
  { icon: FiBarChart2, label: "Báo cáo & thống kê", path: "/admin/reports" },
  { icon: FiSettings, label: "Cài đặt hệ thống", path: "/admin/users?view=settings" },
];

export default function AdminLayout({ children }) {
  return (
    <RoleLayout
      menus={MENUS}
      // portalLabel="Hệ thống quản lý"
      roleLabel="Quản trị viên"
      fallbackName="Người quản trị"
      notificationCount={2}
    >
      {children}
    </RoleLayout>
  );
}
