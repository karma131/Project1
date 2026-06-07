import { useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import api from "../services/api";
import { confirmAction } from "../utils/uiFeedback";

export default function DoctorTable() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    clinicId: "",
    specialtyId: "",
    bio: "",
    experienceYears: "",
  });

  const [specialties, setSpecialties] = useState([]);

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

  const fetchSpecialties = async () => {
    try {
      const res = await api.get("/specialties");
      setSpecialties(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchSpecialties();
  }, []);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();

    if (!form.fullName || !form.email || !form.password || !form.specialtyId) {
      alert("Vui lòng nhập đầy đủ họ tên, email, mật khẩu, chuyên khoa.");
      return;
    }

    try {
      await api.post("/doctors", {
        ...form,
        specialtyId: Number(form.specialtyId),
        clinicId: form.clinicId ? Number(form.clinicId) : null,
        experienceYears: form.experienceYears
          ? Number(form.experienceYears)
          : null,
      });

      setForm({
        fullName: "",
        email: "",
        password: "",
        phone: "",
        clinicId: "",
        specialtyId: "",
        bio: "",
        experienceYears: "",
      });

      setCreating(false);
      fetchDoctors();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Thêm bác sĩ thất bại");
    }
  };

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

  // ==== FLOATING INPUT / TEXTAREA ĐÃ FIX ====

  const FloatInput = ({ label, name, type = "text", value, onChange, ...rest }) => (
    <div className="relative">
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder=" "
        className="peer w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 pt-5 pb-1 text-sm outline-none
                   focus:border-sky-500 focus:bg-white focus:ring-1 focus:ring-sky-500"
        {...rest}
      />
      <label
        htmlFor={name}
        className="
          pointer-events-none absolute left-3 
          -top-2 text-xs text-slate-500
          transition-all duration-150
          peer-placeholder-shown:top-2.5 peer-placeholder-shown:text-sm
          peer-focus:-top-2 peer-focus:text-xs peer-focus:text-sky-500
        "
      >
        {label}
      </label>
    </div>
  );

  const FloatTextarea = ({ label, name, value, onChange, ...rest }) => (
    <div className="relative">
      <textarea
        id={name}
        name={name}
        rows={4}
        value={value}
        onChange={onChange}
        placeholder=" "
        className="peer w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 pt-5 pb-2 text-sm outline-none 
                   focus:border-sky-500 focus:bg-white focus:ring-1 focus:ring-sky-500 resize-none"
        {...rest}
      />
      <label
        htmlFor={name}
        className="
          pointer-events-none absolute left-3 
          -top-2 text-xs text-slate-500
          transition-all duration-150
          peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm
          peer-focus:-top-2 peer-focus:text-xs peer-focus:text-sky-500
        "
      >
        {label}
      </label>
    </div>
  );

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
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl bg-sky-500 text-white text-xs font-semibold px-3 py-2 hover:bg-sky-600"
        >
          <FiPlus size={14} />
          <span>{creating ? "Đóng" : "Thêm bác sĩ"}</span>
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
                Thông tin bác sĩ
              </h3>
              <FloatInput
                label="Họ tên bác sĩ"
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
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <select
                    id="specialtyId"
                    name="specialtyId"
                    value={form.specialtyId}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 pt-5 pb-1 text-sm outline-none 
                               focus:border-sky-500 focus:bg-white focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="">-- Chọn chuyên khoa --</option>
                    {specialties.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <label
                    htmlFor="specialtyId"
                    className="pointer-events-none absolute left-3 -top-2 text-xs text-slate-500"
                  >
                    Chuyên khoa
                  </label>
                </div>
                <FloatInput
                  label="ID bệnh viện (clinicId)"
                  name="clinicId"
                  value={form.clinicId}
                  onChange={handleChange}
                />
              </div>
              <FloatInput
                label="Số năm kinh nghiệm"
                name="experienceYears"
                value={form.experienceYears}
                onChange={handleChange}
              />
            </div>

            {/* Cột phải */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-semibold text-sm text-slate-900 mb-1">
                Tài khoản & hồ sơ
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
              <FloatTextarea
                label="Tiểu sử / giới thiệu"
                name="bio"
                value={form.bio}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="rounded-xl bg-sky-500 text-white text-xs font-semibold px-4 py-2.5 hover:bg-sky-600"
            >
              Lưu bác sĩ
            </button>
          </div>
        </form>
      )}

      {/* TABLE */}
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
                  <td className="px-4 py-2 text-xs text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2">{d.user?.fullName}</td>
                  <td className="px-4 py-2">{d.user?.email}</td>
                  <td className="px-4 py-2">{d.specialty?.name || "-"}</td>
                  <td className="px-4 py-2">{d.clinic?.name || "-"}</td>
                  <td className="px-4 py-2">{d.user?.phone || "-"}</td>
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
