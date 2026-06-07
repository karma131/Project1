import {
  FiCalendar,
  FiFileText,
  FiHome,
  FiStar,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { Outlet } from "react-router-dom";
import RoleLayout from "./RoleLayout";

const MENUS = [
  { icon: FiHome, label: "Tổng quan", path: "/doctor/dashboard" },
  { icon: FiCalendar, label: "Lịch hẹn", path: "/doctor/appointments" },
  { icon: FiUsers, label: "Bệnh nhân", path: "/doctor/patients" },
  { icon: FiFileText, label: "Bệnh án", path: "/doctor/medical-records" },
  { icon: FiStar, label: "Feedback", path: "/doctor/feedback" },
  { icon: FiUser, label: "Hồ sơ", path: "/doctor/profile" },
];

export default function DoctorLayout() {
  return (
    <RoleLayout
      menus={MENUS}
      // portalLabel="Doctor Portal"
      roleLabel="Bác sĩ"
      fallbackName="Bác sĩ"
    >
      <Outlet />
    </RoleLayout>
  );
}
