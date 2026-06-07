// src/pages/admin/ScheduleManagementPage.jsx
import AppointmentCalendar from "../../components/AppointmentCalendar";
export default function ScheduleManagementPage() {
  return (
    <div className="max-w-6xl mx-auto">
      {/* Tiêu đề */}
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Quản lý lịch hẹn
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Xem và điều phối lịch khám của các bác sĩ theo từng ngày.
        </p>
      </div>

      {/* Calendar */}
      <AppointmentCalendar />
    </div>
  );
}
