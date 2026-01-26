// src/pages/admin/PatientCreatePage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiSave, FiX, FiEye, FiEyeOff } from "react-icons/fi";

import api from "../../services/api";

const cn = (...classes) => classes.filter(Boolean).join(" ");

const GENDER_OPTIONS = [
    { value: "MALE", label: "Nam" },
    { value: "FEMALE", label: "Nữ" },
    { value: "OTHER", label: "Khác" },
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
    autoComplete = "off",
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
                    autoComplete={autoComplete}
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

function TextareaField({ label, name, value, onChange, placeholder }) {
    return (
        <div className="w-full">
            <Label htmlFor={name}>{label}</Label>
            <textarea
                id={name}
                name={name}
                rows={4}
                value={value}
                onChange={onChange}
                placeholder={placeholder || "Nhập ghi chú..."}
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

export default function PatientCreatePage() {
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);

    const [form, setForm] = useState({
        fullName: "",
        email: "",
        password: "",
        phone: "",
        gender: "",
        dob: "",
        address: "",
        note: "",
    });

    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: "" }));
    };

    const validate = () => {
        const newErrors = {};

        if (!form.fullName.trim()) newErrors.fullName = "Vui lòng nhập họ tên bệnh nhân.";
        if (!form.email.trim()) newErrors.email = "Vui lòng nhập email đăng nhập.";
        if (!form.password.trim()) newErrors.password = "Vui lòng nhập mật khẩu.";

        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
            newErrors.email = "Email không hợp lệ.";
        }

        if (form.phone && form.phone.trim().length < 8) {
            newErrors.phone = "SĐT không hợp lệ.";
        }

        if (form.dob) {
            const d = new Date(form.dob);
            if (Number.isNaN(d.getTime())) newErrors.dob = "Ngày sinh không hợp lệ.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            setSubmitting(true);

            await api.post("/patients", {
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                password: form.password,
                phone: form.phone?.trim() || null,
                gender: form.gender || null,
                dob: form.dob ? new Date(form.dob).toISOString() : null,
                address: form.address?.trim() || null,
                note: form.note?.trim() || null,
            });

            alert("Thêm bệnh nhân thành công");
            navigate("/admin/users?tab=patients");
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || "Thêm bệnh nhân thất bại");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">Thêm bệnh nhân mới</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Nhập thông tin bệnh nhân và tạo tài khoản đăng nhập.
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
                    desc="Thông tin hiển thị trong hồ sơ bệnh nhân."
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputField
                            label="Họ tên bệnh nhân"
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
                            error={errors.phone}
                        />

                        <SelectField
                            label="Giới tính"
                            name="gender"
                            value={form.gender}
                            onChange={handleChange}
                            options={GENDER_OPTIONS}
                            placeholder="-- Chọn giới tính --"
                            error={errors.gender}
                        />

                        <InputField
                            label="Ngày sinh"
                            name="dob"
                            type="date"
                            value={form.dob}
                            onChange={handleChange}
                            error={errors.dob}
                            placeholder=""
                        />
                    </div>

                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputField
                            label="Địa chỉ"
                            name="address"
                            value={form.address}
                            onChange={handleChange}
                            error={errors.address}
                        />

                        <div />
                    </div>

                    <div className="mt-4">
                        <TextareaField
                            label="Ghi chú"
                            name="note"
                            value={form.note}
                            onChange={handleChange}
                            placeholder="Ví dụ: tiền sử bệnh, dị ứng thuốc, lưu ý đặc biệt..."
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
                            autoComplete="new-email"
                        />

                        <InputField
                            label="Mật khẩu"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={handleChange}
                            error={errors.password}
                            required
                            autoComplete="new-password"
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
                        {submitting ? "Đang lưu..." : "Lưu bệnh nhân"}
                    </button>
                </div>
            </form>
        </div>
    );
}
