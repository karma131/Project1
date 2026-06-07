// src/pages/admin/DoctorTable.jsx
import { useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { confirmAction } from "../../utils/uiFeedback";

const DEGREE_SHORT_VI = {
  BS: "BS.",
  CKI: "CKI.",
  CKII: "CKII.",
  MS: "ThS.",
  PHD: "TS.",
  ASSOC_PROF: "PGS.",
  PROF: "GS.",
};

const formatDoctorName = (d) => {
  const fullName = d?.fullName || "-";
  const degree = d?.degree;
  const prefix = DEGREE_SHORT_VI[degree];
  return prefix ? `${prefix} ${fullName}` : fullName;
};

export default function DoctorTable() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const res = await api.get("/doctors");
      setDoctors(res.data.data || []);
    } catch (err) {
      console.error(err);
      alert("Không tải được danh sách bác sĩ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleDelete = async (id) => {
    const confirmed = await confirmAction({
      title: "Xóa bác sĩ",
      message: "Bạn có chắc muốn xóa bác sĩ này?",
      confirmText: "Xóa bác sĩ",
    });
    if (!confirmed) return;
    try {
      await api.delete(`/doctors/${id}`);
      setDoctors((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      console.error(err);
      alert("Xoá bác sĩ thất bại");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div>
          <h2 className="font-semibold text-slate-900">Danh sách bác sĩ</h2>
          <p className="text-xs text-slate-500">
            Quản lý thông tin bác sĩ, bao gồm tài khoản đăng nhập và chuyên khoa.
          </p>
        </div>

        <button
          onClick={() => navigate("/admin/doctors/new")}
          className="inline-flex items-center gap-1 rounded-xl bg-sky-500 text-white text-xs font-semibold px-3 py-2 hover:bg-sky-600"
        >
          <FiPlus size={14} />
          <span>Thêm bác sĩ</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <p className="p-4 text-sm text-slate-500">Đang tải...</p>
        ) : doctors.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">
            Chưa có bác sĩ nào. Hãy thêm mới.
          </p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs text-slate-500">
                <th className="px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Họ tên</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Chuyên khoa</th>
                <th className="px-4 py-2 font-medium">Bệnh viện</th>
                <th className="px-4 py-2 font-medium">SĐT</th>
                <th className="px-4 py-2 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d, idx) => (
                <tr
                  key={d.id}
                  className="border-t border-slate-100 hover:bg-slate-50/60"
                >
                  <td className="px-4 py-2 text-xs text-slate-500">{idx + 1}</td>
                  <td className="px-4 py-2">{formatDoctorName(d)}</td>
                  <td className="px-4 py-2">{d.email || "-"}</td>
                  <td className="px-4 py-2">{d.specialty || "-"}</td>
                  <td className="px-4 py-2">{d.clinic || "-"}</td>
                  <td className="px-4 py-2">{d.phone || "-"}</td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleDelete(d.id)}
                        className="inline-flex items-center justify-center rounded-full border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
