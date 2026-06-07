import {
  FiCalendar,
  FiDollarSign,
  FiFileText,
  FiStar,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { Outlet } from "react-router-dom";
import PatientChatbot from "../components/PatientChatbot";
import { suggestDoctor } from "../services/patientApi";
import RoleLayout from "./RoleLayout";

const MENUS = [
  { icon: FiCalendar, label: "Lịch hẹn của tôi", path: "/patient/appointments" },
  { icon: FiUsers, label: "Bác sĩ", path: "/patient/doctors" },
  { icon: FiFileText, label: "Hồ sơ khám", path: "/patient/medical-records" },
  { icon: FiStar, label: "Feedback", path: "/patient/feedback" },
  { icon: FiDollarSign, label: "Hóa đơn", path: "/patient/invoices" },
  { icon: FiUser, label: "Hồ sơ", path: "/patient/profile" },
];

export default function PatientLayout() {
  return (
    <>
      <RoleLayout
        menus={MENUS}
        portalLabel="Patient Portal"
        roleLabel="Bệnh nhân"
        fallbackName="Bệnh nhân"
      >
        <Outlet />
      </RoleLayout>

      <PatientChatbot
        title="Chuyên viên Tư vấn"
        onSend={async (text) => {
          const res = await suggestDoctor({ message: text });
          const payload = res?.data?.data ?? res?.data ?? res;

          const reply = payload?.reply || "Mình đã gợi ý bác sĩ phù hợp.";
          const doctors = payload?.doctors || [];

          const lines = [
            reply,
            doctors.length ? "" : "",
            doctors.length
              ? "Bác sĩ đề xuất:"
              : "Hiện chưa có bác sĩ phù hợp, bạn mô tả kỹ hơn nhé.",
            ...doctors.map((doctor, index) => {
              const clinic = doctor.clinic?.name ? ` - ${doctor.clinic.name}` : "";
              const specialty = doctor.specialty ? doctor.specialty : "Chưa rõ";
              const rating =
                typeof doctor.avgRating === "number"
                  ? ` ${doctor.avgRating} sao (${doctor.ratingCount || 0})`
                  : "";
              return `${index + 1}. ${doctor.fullName} (${specialty})${rating}${clinic}`;
            }),
          ].filter(Boolean);

          return lines.join("\n");
        }}
      />
    </>
  );
}
