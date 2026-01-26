// src/pages/admin/DoctorCreatePage.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiSave, FiX, FiEye, FiEyeOff } from "react-icons/fi";

import api from "../../services/api";

const cn = (...classes) => classes.filter(Boolean).join(" ");
const DOCTOR_DEGREE_OPTIONS = [
  { value: "BS", label: "Bác sĩ" },
  { value: "CKI", label: "Chuyên khoa I" },
  { value: "CKII", label: "Chuyên khoa II" },
  { value: "MS", label: "Thạc sĩ" },
  { value: "PHD", label: "Tiến sĩ" },
  { value: "ASSOC_PROF", label: "Phó giáo sư" },
  { value: "PROF", label: "Giáo sư" },
];

function Label({ htmlFor, children, required }) {
return (
        <label
            htmlFor={htmlFor}
            className="block text-xs font-medium text-slate-600 mb-1"
        >
            {children}
            {required && <span className="text-rose-500"> *</span>}
        </label>
    );
}
function ErrorText({ children }) {
    if (!children) return null;
    return <p className="mt-1 text-[11px] text-rose-600">{children}</p>;
}

function InputField({
    label,
    name,
    type = "text",
    value,
    onChange,
    error,
    required,
    placeholder,
    rightSlot,
}) {
    return (
        <div className="w-full">
            <Label htmlFor={name} required={required}>
                {label}
            </Label>

            <div className="relative">
                <input
                    id={name}
                    name={name}
                    type={type}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder || `Nhập ${label.toLowerCase()}...`}
                    className={cn(
                        "w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition",
                        "bg-slate-50 focus:bg-white",
                        "placeholder:text-slate-400",
                        error
                            ? "border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10"
                            : "border-slate-200 focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10",
                        rightSlot ? "pr-12" : ""
                    )}
                    autoComplete="off"
                />

                {rightSlot && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {rightSlot}
                    </div>
                )}
            </div>

            <ErrorText>{error}</ErrorText>
        </div>
    );
}

function SelectField({
    label,
    name,
    value,
    onChange,
    error,
    required,
    options,
    placeholder = "-- Chọn --",
}) {
    return (
        <div className="w-full">
            <Label htmlFor={name} required={required}>
                {label}
            </Label>

            <select
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                className={cn(
                    "w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition",
                    "bg-slate-50 focus:bg-white",
                    error
                        ? "border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10"
                        : "border-slate-200 focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10"
                )}
            >
                <option value="">{placeholder}</option>
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>

            <ErrorText>{error}</ErrorText>
        </div>
    );
}

function TextareaField({ label, name, value, onChange }) {
    return (
        <div className="w-full">
            <Label htmlFor={name}>{label}</Label>
            <textarea
                id={name}
                name={name}
                rows={5}
                value={value}
                onChange={onChange}
                placeholder="Nhập mô tả ngắn về bác sĩ (kinh nghiệm, thế mạnh, lịch sử công tác...)"
                className={cn(
                    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition",
                    "focus:bg-white focus:border-sky-400 focus:ring-4 focus:ring-sky-500/10",
                    "placeholder:text-slate-400"
                )}
            />
        </div>
    );
}

function Section({ title, desc, children }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                {desc && <p className="mt-1 text-xs text-slate-500">{desc}</p>}
            </div>
            <div className="p-6">{children}</div>
        </div>
    );
}

export default function DoctorCreatePage() {
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        password: "",
        phone: "",
        clinicId: "",
        specialtyId: "",
        bio: "",
        experienceYears: "",
        degree: "",
    });

    const [errors, setErrors] = useState({});
    const [specialties, setSpecialties] = useState([]);
    const [clinics, setClinics] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [loadingMeta, setLoadingMeta] = useState(false);

    useEffect(() => {
        const fetchMeta = async () => {
            try {
                setLoadingMeta(true);
                const [specRes, clinicRes] = await Promise.all([
                    api.get("/specialties"),
                    api.get("/clinics").catch(() => ({ data: { data: [] } })), 
                ]);

                setSpecialties(specRes.data.data || []);
                setClinics(clinicRes.data.data || []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoadingMeta(false);
            }
        };

        fetchMeta();
    }, []);

    const specialtyOptions = useMemo(() => {
        return (specialties || []).map((s) => ({
            value: String(s.id),
            label: s.name,
        }));
    }, [specialties]);

    const clinicOptions = useMemo(() => {
        return (clinics || []).map((c) => ({
            value: String(c.id),
            label: c.name,
        }));
    }, [clinics]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: "" }));
    };

    const validate = () => {
        const newErrors = {};

        if (!form.fullName.trim()) newErrors.fullName = "Vui lòng nhập họ tên bác sĩ.";
        if (!form.email.trim()) newErrors.email = "Vui lòng nhập email đăng nhập.";
        if (!form.password.trim()) newErrors.password = "Vui lòng nhập mật khẩu.";
        if (!form.specialtyId) newErrors.specialtyId = "Vui lòng chọn chuyên khoa.";

        if (form.experienceYears) {
            const n = Number(form.experienceYears);
            if (Number.isNaN(n) || n < 0) newErrors.experienceYears = "Số năm kinh nghiệm không hợp lệ.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            setSubmitting(true);

            await api.post("/doctors", {
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                password: form.password,
                phone: form.phone?.trim() || null,
                specialtyId: Number(form.specialtyId),
                clinicId: form.clinicId ? Number(form.clinicId) : null,
                bio: form.bio?.trim() || null,
                experienceYears: form.experienceYears ? Number(form.experienceYears) : null,
            });

            alert("Thêm bác sĩ thành công");
            navigate("/admin/users");
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || "Thêm bác sĩ thất bại");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">Thêm bác sĩ mới</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Nhập thông tin bác sĩ và tạo tài khoản đăng nhập.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                    <FiArrowLeft />
                    Quay lại
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Section: Basic info */}
                <Section
                    title="Thông tin cơ bản"
                    desc="Thông tin hiển thị trong hồ sơ bác sĩ."
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputField
                            label="Họ tên bác sĩ"
                            name="fullName"
                            value={form.fullName}
                            onChange={handleChange}
                            error={errors.fullName}
                            required
                        />

                        <InputField
                            label="Số điện thoại"
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                        />

                        <SelectField
                            label="Chuyên khoa"
                            name="specialtyId"
                            value={form.specialtyId}
                            onChange={handleChange}
                            error={errors.specialtyId}
                            required
                            options={specialtyOptions}
                            placeholder={loadingMeta ? "Đang tải chuyên khoa..." : "-- Chọn chuyên khoa --"}
                        />
                        <SelectField
                            label="Học vị"
                            name="degree"
                            value={form.degree}
                            onChange={handleChange}
                            options={DOCTOR_DEGREE_OPTIONS}
                            placeholder="-- Chọn học vị --"
                            />

                        <InputField
                            label="Số năm kinh nghiệm"
                            name="experienceYears"
                            type="number"
                            value={form.experienceYears}
                            onChange={handleChange}
                            error={errors.experienceYears}
                        />
                    </div>

                    <div className="mt-4">
                        <TextareaField
                            label="Tiểu sử / giới thiệu"
                            name="bio"
                            value={form.bio}
                            onChange={handleChange}
                        />
                    </div>
                </Section>

                {/* Section: Account */}
                <Section
                    title="Tài khoản đăng nhập"
                    desc="Thông tin dùng để đăng nhập hệ thống."
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputField
                            label="Email đăng nhập"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            error={errors.email}
                            required
                        />

                        <InputField
                            label="Mật khẩu"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={handleChange}
                            error={errors.password}
                            required
                            rightSlot={
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="text-slate-400 hover:text-slate-600"
                                    tabIndex={-1}
                                >
                                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                                </button>
                            }
                        />
                    </div>
                </Section>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        disabled={submitting}
                    >
                        <FiX />
                        Hủy
                    </button>

                    <button
                        type="submit"
                        disabled={submitting}
                        className={cn(
                            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white",
                            "bg-sky-500 hover:bg-sky-600",
                            "disabled:opacity-60 disabled:cursor-not-allowed"
                        )}
                    >
                        <FiSave />
                        {submitting ? "Đang lưu..." : "Lưu bác sĩ"}
                    </button>
                </div>
            </form>
        </div>
    );
}
