import { FiGrid, FiUserPlus } from "react-icons/fi";
import { Outlet } from "react-router-dom";
import RoleLayout from "./RoleLayout";

const MENUS = [
  { icon: FiUserPlus, label: "Nhập viện", path: "/staff/admissions" },
  { icon: FiGrid, label: "Giường bệnh", path: "/staff/beds" },
];

export default function StaffLayout() {
  return (
    <RoleLayout
      menus={MENUS}
      portalLabel="Staff Portal"
      roleLabel="Nhân viên y tế"
      fallbackName="Nhân viên y tế"
    >
      <Outlet />
    </RoleLayout>
  );
}
