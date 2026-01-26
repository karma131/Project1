import React, { useEffect, useMemo, useState } from "react";
import { getDoctorProfile, updateDoctorProfile } from "../../services/doctorApi";

const baseInput =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 " +
    "placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300 " +
    "disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed";

function Field({ label, hint, children }) {
    return (
        <div>
            <div className="text-sm font-semibold text-slate-700">
                {label}
            </div>
            <div className="mt-2">
                {children}
            </div>
            {hint ? (
                <div className="mt-1 text-xs text-slate-500">
                    {hint}
                </div>
            ) : null}
        </div>
    );
}

function normalizeDoctorProfile(res) {
    return {
        fullName: res?.user?.fullName ?? "",
        email: res?.user?.email ?? "",
        phone: res?.user?.phone ?? "",
        specialty: res?.specialty?.name ?? "",
        experienceYears: res?.experienceYears ?? "",
        bio: res?.bio ?? "",
    };
}

export default function DoctorProfile() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        fullName: "",
        specialty: "",
        experienceYears: "",
        bio: "",
        phone: "",
        email: "",
    });

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);

                const res = await getDoctorProfile();
                if (!mounted) return;

                const mapped = normalizeDoctorProfile(res);

                setForm({
                    fullName: mapped.fullName,
                    specialty: mapped.specialty,
                    experienceYears: String(mapped.experienceYears),
                    bio: mapped.bio,
                    phone: mapped.phone,
                    email: mapped.email,
                });
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const update = (k) => (e) =>
        setForm((p) => ({
            ...p,
            [k]: e.target.value,
        }));

    const canSave = useMemo(() => {
        return (
            String(form.fullName).trim() &&
            String(form.email).trim()
        );
    }, [form.fullName, form.email]);

    const onSave = async () => {
        try {
            setSaving(true);

            await updateDoctorProfile({
                experienceYears: Number(form.experienceYears || 0),
                bio: form.bio,
                specialty: form.specialty,
                user: {
                    fullName: form.fullName,
                    phone: form.phone,
                    email: form.email,
                },
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
            {/* Title */}
            <div>
                <div className="text-xl font-extrabold text-slate-900">
                    Hồ sơ bác sĩ
                </div>
                <div className="mt-1 text-sm text-slate-500">
                    Cập nhật thông tin để bệnh nhân xem được hồ sơ chính xác.
                </div>
            </div>

            {/* Card */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="p-6 border-b border-slate-200">
                    <div className="text-sm font-bold text-slate-900">
                        Thông tin cá nhân
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                        Các thông tin hiển thị trên hồ sơ bác sĩ.
                    </div>
                </div>

                <div className="p-6">
                    {loading ? (
                        <div className="py-10 text-center text-sm text-slate-400">
                            Đang tải...
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Field label="Họ tên">
                                    <input
                                        className={baseInput}
                                        value={form.fullName}
                                        onChange={update("fullName")}
                                        disabled={saving}
                                    />
                                </Field>

                                <Field label="Chuyên khoa">
                                    <input
                                        className={baseInput}
                                        value={form.specialty}
                                        onChange={update("specialty")}
                                        disabled={saving}
                                    />
                                </Field>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Field label="Số năm kinh nghiệm">
                                    <input
                                        className={baseInput}
                                        value={form.experienceYears}
                                        onChange={update("experienceYears")}
                                        inputMode="numeric"
                                        disabled={saving}
                                    />
                                </Field>

                                <Field label="SĐT">
                                    <input
                                        className={baseInput}
                                        value={form.phone}
                                        onChange={update("phone")}
                                        disabled={saving}
                                    />
                                </Field>
                            </div>

                            <Field label="Email">
                                <input
                                    className={baseInput + " bg-slate-50"}
                                    value={form.email}
                                    disabled
                                />
                            </Field>

                            <Field label="Giới thiệu">
                                <textarea
                                    className={baseInput}
                                    value={form.bio}
                                    onChange={update("bio")}
                                    rows={5}
                                    disabled={saving}
                                />
                            </Field>

                            <div className="pt-2 flex justify-end">
                                <button
                                    onClick={onSave}
                                    disabled={saving || !canSave}
                                    className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white
                                               hover:bg-slate-800 transition active:scale-[0.99]
                                               disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {saving ? "Đang lưu..." : "Lưu thay đổi"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
