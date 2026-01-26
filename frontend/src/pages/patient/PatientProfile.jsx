import { useEffect, useState } from "react";
import {
    getMyPatientProfile,
    updateMyPatientProfile,
} from "../../services/patientApi";

export default function PatientProfile() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        fullName: "",
        phone: "",
        email: "",
        gender: "",
        dob: "",
        address: "",
        insuranceCode: "",
        note: "",
    });

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setError("");

                const profile = await getMyPatientProfile();
                if (!mounted) return;

                setForm({
                    fullName: profile?.user?.fullName || "",
                    phone: profile?.user?.phone || "",
                    email: profile?.user?.email || "",
                    gender: profile?.gender || "",
                    dob: profile?.dob ? String(profile.dob).slice(0, 10) : "",
                    address: profile?.address || "",
                    insuranceCode: profile?.insuranceCode || "",
                    note: profile?.note || "",
                });
            } catch (e) {
                setError(e?.response?.data?.message || e?.message || "Lỗi tải dữ liệu");
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const onChange = (key) => (e) => {
        setForm((prev) => ({
            ...prev,
            [key]: e.target.value,
        }));
    };

    const onSave = async () => {
        try {
            setSaving(true);
            setError("");

            await updateMyPatientProfile({
                fullName: form.fullName,
                phone: form.phone,
                gender: form.gender || null,
                dob: form.dob || null,
                address: form.address || null,
                insuranceCode: form.insuranceCode || null,
                note: form.note || null,
            });
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi cập nhật");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-2xl font-semibold text-slate-800">
                    Hồ sơ bệnh nhân
                </p>
                <p className="text-sm text-slate-500">
                    {/* Cập nhật thông tin cá nhân */}
                </p>
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input label="Họ và tên" value={form.fullName} onChange={onChange("fullName")} disabled={loading} />
                    <Input label="Số điện thoại" value={form.phone} onChange={onChange("phone")} disabled={loading} />
                    <Input label="Email" value={form.email} onChange={onChange("email")} disabled readOnly />

                    <Select
                        label="Giới tính"
                        value={form.gender}
                        onChange={onChange("gender")}
                        disabled={loading}
                        options={[
                            { value: "", label: "Chọn" },
                            { value: "MALE", label: "Nam" },
                            { value: "FEMALE", label: "Nữ" },
                            { value: "OTHER", label: "Khác" },
                        ]}
                    />

                    <Input
                        label="Ngày sinh"
                        type="date"
                        value={form.dob}
                        onChange={onChange("dob")}
                        disabled={loading}
                    />

                    <Input label="Địa chỉ" value={form.address} onChange={onChange("address")} disabled={loading} />
                    <Input label="Mã BHYT" value={form.insuranceCode} onChange={onChange("insuranceCode")} disabled={loading} />

                    <Textarea
                        label="Ghi chú"
                        value={form.note}
                        onChange={onChange("note")}
                        disabled={loading}
                        className="md:col-span-2"
                    />
                </div>

                <div className="mt-4 flex justify-end">
                    <button
                        onClick={onSave}
                        disabled={loading || saving}
                        className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                    >
                        {saving ? "Đang lưu..." : "Lưu"}
                    </button>
                </div>
            </div>
        </div>
    );
}

function Input({ label, value, onChange, disabled, type = "text", readOnly = false }) {
    return (
        <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">{label}</span>
            <input
                type={type}
                value={value}
                onChange={onChange}
                disabled={disabled}
                readOnly={readOnly}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400 disabled:bg-slate-50"
            />
        </label>
    );
}

function Textarea({ label, value, onChange, disabled, className = "" }) {
    return (
        <label className={`space-y-1 ${className}`}>
            <span className="text-xs font-medium text-slate-600">{label}</span>
            <textarea
                value={value}
                onChange={onChange}
                disabled={disabled}
                rows={4}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400 disabled:bg-slate-50"
            />
        </label>
    );
}

function Select({ label, value, onChange, disabled, options }) {
    return (
        <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">{label}</span>
            <select
                value={value}
                onChange={onChange}
                disabled={disabled}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400 disabled:bg-slate-50"
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
        </label>
    );
}
