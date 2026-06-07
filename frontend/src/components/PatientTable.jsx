import { useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import api from "../services/api";
import { confirmAction } from "../utils/uiFeedback";

export default function PatientTable() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    gender: "MALE",
  });

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const res = await api.get("/patients");
      setPatients(res.data.data || []);
    } catch (err) {
      console.error(err);
      alert("Không tải được danh sách bệnh nhân");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      if (!form.fullName || !form.email || !form.password) {
        alert("Vui lòng nhập đầy đủ họ tên, email và mật khẩu!");
        return;
      }

      await api.post("/patients", { ...form });

      setForm({
        fullName: "",
        email: "",
        password: "",
        phone: "",
        gender: "MALE",
      });
      setCreating(false);
      fetchPatients();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Thêm bệnh nhân thất bại");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmAction({
      title: "Xóa bệnh nhân",
      message: "Bạn có chắc muốn xóa bệnh nhân này?",
      confirmText: "Xóa bệnh nhân",
    });
    if (!confirmed) return;
    try {
      await api.delete(`/patients/${id}`);
      setPatients((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error(err);
      alert("Xoá bệnh nhân thất bại");
    }
  };

  const FloatInput = ({ label, name, type = "text", ...rest }) => (
    <div className="relative">
      <input
        id={name}
        name={name}
        type={type}
        className="peer w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 pt-5 pb-1 text-sm outline-none placeholder-transparent transition-all focus:border-sky-500 focus:bg-white focus:ring-1 focus:ring-sky-500"
        placeholder={label}
        {...rest}
      />
      <label
        htmlFor={name}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 transition-all duration-150 
        peer-placeholder-shown:top-1/2 peer-placeholder-shown:text-sm
        peer-focus:top-1.5 peer-focus:text-xs peer-focus:text-sky-500 peer-focus:-translate-y-0"
      >
        {label}
      </label>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div>
          <h2 className="font-semibold text-slate-900">Danh sách bệnh nhân</h2>
          <p className="text-xs text-slate-500">
            Quản lý hồ sơ bệnh nhân đến khám
          </p>
        </div>
        <button
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl bg-sky-500 text-white text-xs font-semibold px-3 py-2 hover:bg-sky-600"
        >
          <FiPlus size={14} />
          <span>{creating ? "Đóng" : "Thêm bệnh nhân"}</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="px-4 pt-4 pb-5 border-b border-slate-100 space-y-4 bg-slate-50/60"
        >
          <div className="grid lg:grid-cols-2 gap-4">
  
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-semibold text-sm text-slate-900 mb-1">
                Thông tin bệnh nhân
              </h3>
              <FloatInput
                label="Họ tên bệnh nhân"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
              />
              <FloatInput
                label="Số điện thoại"
                name="phone"
                value={form.phone}
                onChange={handleChange}
              />
              <div className="relative">
                <select
                  id="gender"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 pt-5 pb-1 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-1 focus:ring-sky-500"
                >
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
                <span className="pointer-events-none absolute left-3 top-1.5 text-xs text-slate-500">
                  Giới tính
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-semibold text-sm text-slate-900 mb-1">
                Tài khoản đăng nhập
              </h3>
              <FloatInput
                label="Email đăng nhập"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
              />
              <FloatInput
                label="Mật khẩu"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="rounded-xl bg-sky-500 text-white text-xs font-semibold px-4 py-2.5 hover:bg-sky-600"
            >
              Lưu bệnh nhân
            </button>
          </div>
        </form>
      )}

      {/* TABLE */}
      <div className="overflow-x-auto">
        {loading ? (
          <p className="p-4 text-sm text-slate-500">Đang tải...</p>
        ) : patients.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">
            Chưa có bệnh nhân nào. Hãy thêm mới.
          </p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs text-slate-500">
                <th className="px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Họ tên</th>
                <th className="px-4 py-2 font-medium">Giới tính</th>
                <th className="px-4 py-2 font-medium">SĐT</th>
                <th className="px-4 py-2 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p, idx) => (
                <tr
                  key={p.id}
                  className="border-t border-slate-100 hover:bg-slate-50/60"
                >
                  <td className="px-4 py-2 text-xs text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2">{p.fullName}</td>
                  <td className="px-4 py-2">{p.gender}</td>
                  <td className="px-4 py-2">{p.phone || "-"}</td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleDelete(p.id)}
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
