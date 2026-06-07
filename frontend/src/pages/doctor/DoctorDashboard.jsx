import { useEffect, useMemo, useState } from "react";
import {
  FiActivity,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDownload,
  FiFilter,
  FiPlus,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import {
  AreaChart,
  Donut,
  MetricCard,
  StatusBadge,
  WidgetCard,
  formatNumber,
} from "../../components/dashboard/DashboardWidgets";
import { getDoctorDashboard } from "../../services/doctorApi";
import { downloadCsv } from "../../utils/csvExport";
import { formatDateTime } from "../../utils/format";

const MONTHS = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];

function getStatusText(status) {
  const value = String(status || "").toUpperCase();
  if (value === "COMPLETED") return "Hoàn thành";
  if (value === "CONFIRMED") return "Đã xác nhận";
  if (value === "SCHEDULED") return "Đã lên lịch";
  if (value === "CHECKED_IN" || value === "CHECKED-IN") return "Đã tiếp nhận";
  if (value === "PENDING") return "Chờ duyệt";
  if (value.includes("CANCELLED") || value === "CANCELED") return "Đã hủy";
  if (value === "NO_SHOW") return "Vắng mặt";
  return status || "-";
}

function getPatientName(item) {
  return (
    item.patientName ||
    item.patient?.user?.fullName ||
    item.patient?.fullName ||
    item.dependent?.fullName ||
    "Bệnh nhân"
  );
}

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await getDoctorDashboard({ limit: 240 });
        if (mounted) setData(res);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const appointments = useMemo(() => data?.appointments || [], [data]);
  const stats = data?.stats || {};

  const completed = useMemo(
    () => appointments.filter((item) => String(item.status).toUpperCase() === "COMPLETED"),
    [appointments]
  );

  const uniquePatients = useMemo(() => {
    const ids = new Set();
    appointments.forEach((item) => {
      const id = item.patientProfileId || item.patient?.id || getPatientName(item);
      ids.add(id);
    });
    return ids.size;
  }, [appointments]);

  const returnRate = useMemo(() => {
    const counts = new Map();
    completed.forEach((item) => {
      const id = item.patientProfileId || item.patient?.id || getPatientName(item);
      counts.set(id, (counts.get(id) || 0) + 1);
    });
    const total = counts.size;
    const returning = [...counts.values()].filter((count) => count > 1).length;
    return total ? Math.round((returning / total) * 100) : 0;
  }, [completed]);

  const monthlyPatients = useMemo(() => {
    const now = new Date();
    const buckets = Array(8).fill(0);
    completed.forEach((item) => {
      const date = new Date(item.scheduledAt || item.startTime);
      if (Number.isNaN(date.getTime())) return;
      const diff = (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth();
      if (diff >= 0 && diff < 8) buckets[7 - diff] += 1;
    });
    const labels = buckets.map((_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      return MONTHS[date.getMonth()];
    });
    return { labels, values: buckets };
  }, [completed]);

  const topReasons = useMemo(() => {
    const map = new Map();
    appointments.forEach((item) => {
      const reason = String(item.reason || "Tư vấn").trim();
      map.set(reason, (map.get(reason) || 0) + 1);
    });
    return [...map.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [appointments]);

  const progressReport = useMemo(() => {
    const counts = {
      completed: 0,
      pending: 0,
      confirmed: 0,
      cancelled: 0,
      other: 0,
    };

    appointments.forEach((item) => {
      const status = String(item.status || "").toUpperCase();
      if (status === "COMPLETED") counts.completed += 1;
      else if (status === "PENDING") counts.pending += 1;
      else if (["CONFIRMED", "SCHEDULED", "CHECKED_IN", "CHECKED-IN"].includes(status)) counts.confirmed += 1;
      else if (status.includes("CANCELLED") || status === "CANCELED" || status === "NO_SHOW") counts.cancelled += 1;
      else counts.other += 1;
    });

    const total = appointments.length;
    const toPercent = (count) => (total ? (count / total) * 100 : 0);
    const segments = [
      { label: "Hoàn thành", value: toPercent(counts.completed), color: "#7c5cff" },
      { label: "Chờ duyệt", value: toPercent(counts.pending), color: "#ff8585" },
      { label: "Đã xác nhận", value: toPercent(counts.confirmed), color: "#36c8dd" },
      { label: "Đã hủy", value: toPercent(counts.cancelled), color: "#f59e0b" },
    ];

    if (counts.other > 0) {
      segments.push({ label: "Khác", value: toPercent(counts.other), color: "#94a3b8" });
    }

    return {
      donePercent: Math.round(toPercent(counts.completed)),
      segments: segments.filter((segment) => segment.value > 0),
    };
  }, [appointments]);

  const donePercent = progressReport.donePercent;

  const exportOverviewCsv = () => {
    downloadCsv(
      `thong-ke-bac-si-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Chỉ số", "Giá trị"],
      [
        { "Chỉ số": "Tổng bệnh nhân", "Giá trị": uniquePatients },
        { "Chỉ số": "Tổng lịch hẹn", "Giá trị": appointments.length },
        { "Chỉ số": "Lịch hôm nay", "Giá trị": stats.today || 0 },
        { "Chỉ số": "Lịch chờ duyệt", "Giá trị": stats.pending || 0 },
        { "Chỉ số": "Lịch đã xác nhận", "Giá trị": stats.confirmed || 0 },
        { "Chỉ số": "Lịch hoàn thành", "Giá trị": completed.length },
        { "Chỉ số": "Lịch đã hủy", "Giá trị": stats.cancelled || 0 },
        { "Chỉ số": "Tỷ lệ hoàn thành", "Giá trị": `${donePercent}%` },
        { "Chỉ số": "Tỷ lệ quay lại", "Giá trị": `${returnRate}%` },
        ...topReasons.map((item) => ({
          "Chỉ số": `Lý do khám - ${item.label}`,
          "Giá trị": item.count,
        })),
        ...monthlyPatients.labels.map((label, index) => ({
          "Chỉ số": `Bệnh nhân ${label}`,
          "Giá trị": monthlyPatients.values[index] || 0,
        })),
      ]
    );
  };

  const exportAppointmentsCsv = () => {
    downloadCsv(
      `danh-sach-lich-hen-bac-si-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Mã lịch", "Tên bệnh nhân", "Thời gian", "Lý do khám", "Trạng thái"],
      appointments.map((item) => ({
        "Mã lịch": `#APT-${String(item.id).padStart(5, "0")}`,
        "Tên bệnh nhân": getPatientName(item),
        "Thời gian": formatDateTime(item.scheduledAt || item.startTime),
        "Lý do khám": item.reason || "-",
        "Trạng thái": getStatusText(item.status),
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
          <button
            type="button"
            onClick={exportOverviewCsv}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm"
          >
            <FiDownload size={14} />
            Xuất CSV
          </button>
          <button
            onClick={() => navigate("/doctor/appointments")}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            <FiPlus size={14} />
            Tạo lịch khám
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <WidgetCard title="Phân tích ca khám" icon={FiActivity}>
          <div className="flex items-center gap-4">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-[conic-gradient(#7c5cff_0_38%,#ff8585_38%_68%,#36c8dd_68%_100%)] p-2">
              <div className="grid h-full w-full place-items-center rounded-full bg-white text-center">
                <span className="text-sm font-black text-slate-900">{formatNumber(completed.length)}</span>
                <span className="-mt-5 text-[10px] font-semibold text-slate-400">Tổng ca</span>
              </div>
            </div>
            <div className="flex-1 space-y-2 text-xs">
              {topReasons.map((item, index) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ["#7c5cff", "#ff8585", "#36c8dd"][index] }} />
                    {item.label}
                  </span>
                  <span className="font-black text-slate-900">{formatNumber(item.count)}</span>
                </div>
              ))}
            </div>
          </div>
        </WidgetCard>

        <MetricCard
          title="Hồ sơ bệnh nhân"
          icon={FiUserCheck}
          value={formatNumber(uniquePatients)}
          subtitle={`${formatNumber(stats.today || 0)} lịch hôm nay`}
          color="emerald"
          progress={Math.max(18, returnRate)}
        />

        <MetricCard
          title="Lịch hẹn đã xử lý"
          icon={FiCheckCircle}
          value={formatNumber(completed.length)}
          subtitle={`${formatNumber(stats.pending || 0)} đang chờ, ${formatNumber(stats.cancelled || 0)} đã hủy`}
          color="cyan"
          progress={donePercent}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.95fr]">
        <WidgetCard title="Thống kê bệnh nhân đến khám" icon={FiActivity} action={false}>
          {monthlyPatients.values.some(Boolean) ? (
            <AreaChart labels={monthlyPatients.labels} values={monthlyPatients.values} />
          ) : (
            <div className="grid h-[300px] place-items-center text-sm font-semibold text-slate-400">
              {loading ? "Đang tải dữ liệu..." : "Chưa có dữ liệu thống kê"}
            </div>
          )}
        </WidgetCard>

        <WidgetCard title="Báo cáo tiến độ" icon={FiClock} action={false}>
          <Donut
            value={donePercent}
            segments={progressReport.segments}
          />
        </WidgetCard>
      </div>

      <WidgetCard title="Danh sách bệnh nhân" icon={FiUsers} action={false}>
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={exportAppointmentsCsv}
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
                  <th className="px-4 py-3">Mã lịch</th>
                  <th className="px-4 py-3">Tên bệnh nhân</th>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Lý do khám</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {appointments.slice(0, 8).map((item) => (
                  <tr key={item.id} className="bg-white hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-700">#APT-{String(item.id).padStart(5, "0")}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{getPatientName(item)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(item.scheduledAt || item.startTime)}</td>
                    <td className="px-4 py-3 text-slate-600">{item.reason || "-"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge active={String(item.status).toUpperCase() === "COMPLETED"} label={getStatusText(item.status)} />
                    </td>
                  </tr>
                ))}
                {!loading && appointments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm font-semibold text-slate-400">
                      Chưa có lịch hẹn.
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
