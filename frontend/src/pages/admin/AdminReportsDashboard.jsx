import { useEffect, useMemo, useState } from "react";
import {
  FiActivity,
  FiBell,
  FiCalendar,
  FiDownload,
  FiFileText,
  FiFilter,
  FiMail,
  FiPlus,
  FiTrendingUp,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import {
  AreaChart,
  Donut,
  MetricCard,
  StatusBadge,
  WidgetCard,
  formatCurrency,
  formatNumber,
} from "../../components/dashboard/DashboardWidgets";
import { fetchAdminReportOverview } from "../../services/adminApi";
import { downloadCsv } from "../../utils/csvExport";

const MONTHS = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];

function normalizePatientName(item) {
  return item.fullName || item.user?.fullName || item.patient?.user?.fullName || "Bệnh nhân";
}

function normalizeDate(item) {
  const value = item.createdAt || item.scheduledAt || item.lastVisit;
  if (!value) return "-";
  return new Date(value).toLocaleDateString("vi-VN");
}

function getDiagnosisLabel(item) {
  const value = String(item.diagnosis || item.lastVisitStatus || "").toUpperCase();
  const labels = {
    PENDING: "Chờ xác nhận",
    SCHEDULED: "Đã lên lịch",
    CONFIRMED: "Đã xác nhận",
    CHECKED_IN: "Đã tiếp nhận",
    "CHECKED-IN": "Đã tiếp nhận",
    COMPLETED: "Đã hoàn thành",
    CANCELLED: "Đã hủy",
    CANCELED: "Đã hủy",
    CANCELLED_BY_DOCTOR: "Bác sĩ đã hủy",
    CANCELLED_BY_PATIENT: "Bệnh nhân đã hủy",
    NO_SHOW: "Không đến khám",
  };
  return labels[value] || item.diagnosis || "Khám tổng quát";
}

function buildMonthlySeries(items, dateField = "createdAt") {
  const now = new Date();
  const buckets = Array(8).fill(0);
  items.forEach((item) => {
    const date = new Date(item[dateField] || item.scheduledAt || item.lastVisit || item.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const diff = (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth();
    if (diff >= 0 && diff < 8) buckets[7 - diff] += 1;
  });
  return {
    labels: buckets.map((_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      return MONTHS[date.getMonth()];
    }),
    values: buckets,
  };
}

export default function AdminReportsDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const payload = await fetchAdminReportOverview();
        if (mounted) setData(payload);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const totals = data?.totals || {};
  const doctors = data?.doctors || [];
  const patients = data?.patients || [];
  const appointments = data?.appointments || [];
  const payments = data?.payments || [];

  const appointmentSeries = useMemo(() => {
    if (Array.isArray(data?.appointmentMonthly) && data.appointmentMonthly.length) {
      return {
        labels: data.appointmentMonthly.map((item) => item.label),
        values: data.appointmentMonthly.map((item) => Number(item.count || 0)),
      };
    }
    return buildMonthlySeries(appointments, "scheduledAt");
  }, [appointments, data]);

  const completed = Number(totals.completedAppointments || 0);
  const allAppointments = Number(totals.appointments || appointments.length || 0);
  const donePercent = allAppointments ? Math.round((completed / allAppointments) * 100) : 0;
  const pendingPercent = allAppointments ? Math.round((Number(totals.pendingAppointments || 0) / allAppointments) * 100) : 0;
  const patientPercent = Math.min(100, Math.max(20, Math.round((Number(totals.patients || patients.length || 0) / Math.max(1, Number(totals.doctors || doctors.length || 1) * 20)) * 100)));

  const revenueBreakdown = useMemo(() => {
    const success = payments.filter((item) => String(item.status).toUpperCase() === "SUCCESS");
    const pending = payments.filter((item) => String(item.status).toUpperCase() === "PENDING");
    const failed = payments.filter((item) => ["FAILED", "CANCELLED"].includes(String(item.status).toUpperCase()));
    return [
      { label: "Đã thu", value: success.reduce((sum, item) => sum + Number(item.amount || 0), 0), color: "#7c5cff" },
      { label: "Chờ duyệt", value: pending.reduce((sum, item) => sum + Number(item.amount || 0), 0), color: "#ff8585" },
      { label: "Từ chối", value: failed.reduce((sum, item) => sum + Number(item.amount || 0), 0), color: "#36c8dd" },
    ];
  }, [payments]);

  const exportOverviewCsv = () => {
    downloadCsv(
      `bao-cao-tong-quan-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Chỉ số", "Giá trị"],
      [
        { "Chỉ số": "Tổng bác sĩ", "Giá trị": totals.doctors || doctors.length },
        { "Chỉ số": "Tổng bệnh nhân", "Giá trị": totals.patients || patients.length },
        { "Chỉ số": "Tổng lịch hẹn", "Giá trị": totals.appointments || appointments.length },
        { "Chỉ số": "Lịch hoàn thành", "Giá trị": completed },
        { "Chỉ số": "Lịch chờ duyệt", "Giá trị": totals.pendingAppointments || 0 },
        { "Chỉ số": "Thanh toán chờ duyệt", "Giá trị": totals.pendingPayments || 0 },
        { "Chỉ số": "Doanh thu", "Giá trị": totals.revenue || 0 },
        ...revenueBreakdown.map((item) => ({
          "Chỉ số": `Thanh toán - ${item.label}`,
          "Giá trị": item.value,
        })),
        ...appointmentSeries.labels.map((label, index) => ({
          "Chỉ số": `Lịch hẹn ${label}`,
          "Giá trị": appointmentSeries.values[index] || 0,
        })),
      ]
    );
  };

  const exportPatientsCsv = () => {
    downloadCsv(
      `danh-sach-benh-nhan-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Mã người dùng", "Tên bệnh nhân", "Mã hồ sơ", "Ngày tiếp nhận", "Chẩn đoán", "Trạng thái"],
      patients.map((item) => ({
        "Mã người dùng": `#USR-${String(item.id).padStart(5, "0")}`,
        "Tên bệnh nhân": normalizePatientName(item),
        "Mã hồ sơ": `#BG${String(item.id).padStart(10, "0")}`,
        "Ngày tiếp nhận": normalizeDate(item),
        "Chẩn đoán": getDiagnosisLabel(item),
        "Trạng thái": "Hoạt động",
      }))
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Thống kê tổng quan</h1>
          <div className="mt-5 inline-flex items-center gap-2 rounded-md bg-white px-3 py-2 text-xs font-semibold text-slate-500 shadow-sm">
            <FiCalendar size={14} />
            Cập nhật gần nhất: Tháng 01/2024 - Tháng 10/2024
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[FiMail, FiBell].map((Icon, index) => (
            <button key={index} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm">
              <Icon size={15} />
            </button>
          ))}
          <button
            type="button"
            onClick={exportOverviewCsv}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm"
          >
            <FiDownload size={14} />
            Xuất CSV
          </button>
          <button className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700">
            <FiFileText size={14} />
            Tạo báo cáo
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <WidgetCard title="Phân tích thanh toán" icon={FiTrendingUp}>
          <div className="flex items-center gap-4">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-[conic-gradient(#7c5cff_0_44%,#ff8585_44%_70%,#36c8dd_70%_100%)] p-2">
              <div className="grid h-full w-full place-items-center rounded-full bg-white text-center">
                <span className="text-sm font-black text-slate-900">{formatNumber(payments.length)}</span>
                <span className="-mt-5 text-[10px] font-semibold text-slate-400">Hóa đơn</span>
              </div>
            </div>
            <div className="flex-1 space-y-2 text-xs">
              {revenueBreakdown.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                  <span className="font-black text-slate-900">{formatCurrency(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </WidgetCard>

        <MetricCard
          title="Hồ sơ bệnh nhân"
          icon={FiUserCheck}
          value={formatNumber(totals.patients || patients.length)}
          subtitle={`${formatNumber(totals.doctors || doctors.length)} bác sĩ đang quản lý`}
          color="emerald"
          progress={patientPercent}
        />

        <MetricCard
          title="Lịch hẹn đã xử lý"
          icon={FiActivity}
          value={formatNumber(totals.appointments || appointments.length)}
          subtitle={`${formatNumber(completed)} lịch hoàn thành`}
          color="cyan"
          progress={donePercent}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.95fr]">
        <WidgetCard title="Thống kê bệnh nhân đến khám" icon={FiActivity} action={false}>
          {appointmentSeries.values.some(Boolean) ? (
            <AreaChart labels={appointmentSeries.labels} values={appointmentSeries.values} />
          ) : (
            <div className="grid h-[300px] place-items-center text-sm font-semibold text-slate-400">
              {loading ? "Đang tải dữ liệu..." : "Chưa có dữ liệu thống kê"}
            </div>
          )}
        </WidgetCard>

        <WidgetCard title="Báo cáo tiến độ" icon={FiActivity} action={false}>
          <div className="mb-3 flex justify-end">
            <button className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">
              <FiPlus size={14} />
              Thêm báo cáo
            </button>
          </div>
          <Donut
            value={donePercent}
            segments={[
              { label: "Hoàn thành", value: donePercent, color: "#7c5cff" },
              { label: "Chờ duyệt", value: pendingPercent, color: "#ff8585" },
              { label: "Khác", value: Math.max(0, 100 - donePercent - pendingPercent), color: "#36c8dd" },
            ]}
          />
        </WidgetCard>
      </div>

      <WidgetCard title="Danh sách bệnh nhân" icon={FiUsers} action={false}>
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={exportPatientsCsv}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600"
          >
            <FiFilter size={14} />
            Lọc
          </button>
          <button className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">
            <FiDownload size={14} />
            Xuất
          </button>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-blue-50 text-left text-xs font-black text-blue-900">
                <tr>
                  <th className="px-4 py-3">Mã người dùng</th>
                  <th className="px-4 py-3">Tên bệnh nhân</th>
                  <th className="px-4 py-3">Mã hồ sơ</th>
                  <th className="px-4 py-3">Ngày tiếp nhận</th>
                  <th className="px-4 py-3">Chẩn đoán</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {patients.slice(0, 8).map((item) => (
                  <tr key={item.id} className="bg-white hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-700">#USR-{String(item.id).padStart(5, "0")}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{normalizePatientName(item)}</td>
                    <td className="px-4 py-3 text-slate-600">#BG{String(item.id).padStart(10, "0")}</td>
                    <td className="px-4 py-3 text-slate-600">{normalizeDate(item)}</td>
                    <td className="px-4 py-3 text-slate-600">{getDiagnosisLabel(item)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge active label="Hoạt động" />
                    </td>
                  </tr>
                ))}
                {!loading && patients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm font-semibold text-slate-400">
                      Chưa có bệnh nhân.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </WidgetCard>
    </div>
  );
}
