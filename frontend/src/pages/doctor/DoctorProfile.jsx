import React, { useEffect, useMemo, useState } from "react";
import { FiCamera, FiEyeOff, FiLock, FiSave, FiUser } from "react-icons/fi";
import { getDoctorProfile, updateDoctorProfile } from "../../services/doctorApi";
import { updateMyAvatar } from "../../services/meApi";
import { formatDoctorNameWithDegree, getDoctorAvatarById } from "../../utils/doctorUi";

const baseInput =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 " +
    "placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-300 " +
    "disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed";

function normalizeDoctorProfile(res) {
    return {
        id: res?.id,
        degree: res?.degree,
        fullName: res?.user?.fullName ?? res?.fullName ?? "",
        email: res?.user?.email ?? res?.email ?? "",
        phone: res?.user?.phone ?? res?.phone ?? "",
        specialty: res?.specialty?.name ?? res?.specialty ?? "",
        clinic: res?.clinic?.name ?? "",
        address: res?.clinic?.address ?? res?.address ?? "",
        experienceYears: res?.experienceYears ?? "",
        bio: res?.bio ?? "",
        avatarUrl: res?.user?.avatarUrl ?? res?.avatarUrl ?? "",
        raw: res,
    };
}

function InfoRow({ label, value }) {
    return (
        <div>
            <p className="text-sm font-semibold text-slate-400">{label}</p>
            <p className="mt-1 text-base font-extrabold text-slate-800">{value || "-"}</p>
        </div>
    );
}

function Field({ label, children }) {
    return (
        <label className="block">
            <span className="text-sm font-bold text-slate-600">{label}</span>
            <span className="mt-2 block">{children}</span>
        </label>
    );
}

function Toggle({ label, enabled, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center justify-between gap-4 rounded-2xl px-1 py-2 text-left"
        >
            <span className="text-sm font-bold text-slate-700">{label}</span>
            <span
                className={[
                    "relative inline-flex h-7 w-12 rounded-full transition-colors duration-300",
                    enabled ? "bg-blue-600" : "bg-slate-300",
                ].join(" ")}
            >
                <span
                    className={[
                        "absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-300",
                        enabled ? "translate-x-6" : "translate-x-1",
                    ].join(" ")}
                />
            </span>
        </button>
    );
}

function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function syncStoredUser(user) {
    const current = JSON.parse(localStorage.getItem("user") || "{}");
    localStorage.setItem("user", JSON.stringify({ ...current, ...user }));
    window.dispatchEvent(new Event("user:updated"));
}

export default function DoctorProfile() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [avatarSaving, setAvatarSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [profile, setProfile] = useState(null);
    const [notice, setNotice] = useState("");
    const [notifications, setNotifications] = useState({
        appointments: true,
        feedback: true,
        system: false,
    });

    const [passwordForm, setPasswordForm] = useState({
        current: "",
        next: "",
        confirm: "",
    });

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
                setProfile(mapped);
                setForm({
                    fullName: mapped.fullName,
                    specialty: mapped.specialty,
                    experienceYears: String(mapped.experienceYears ?? ""),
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
        return String(form.fullName).trim() && String(form.email).trim();
    }, [form.fullName, form.email]);

    const displayDoctor = useMemo(() => {
        return {
            ...(profile?.raw || {}),
            id: profile?.id,
            degree: profile?.degree,
            user: {
                ...profile?.raw?.user,
                fullName: form.fullName || profile?.fullName,
                email: form.email || profile?.email,
                phone: form.phone || profile?.phone,
            },
        };
    }, [form.email, form.fullName, form.phone, profile]);

    const avatar = profile?.avatarUrl || getDoctorAvatarById(profile?.id);

    const onSave = async () => {
        try {
            setSaving(true);
            setNotice("");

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

            setProfile((p) => ({
                ...p,
                fullName: form.fullName,
                phone: form.phone,
                email: form.email,
                specialty: form.specialty,
                experienceYears: form.experienceYears,
                bio: form.bio,
            }));
            setEditing(false);
            setNotice("Đã lưu thông tin hồ sơ.");
        } finally {
            setSaving(false);
        }
    };

    const onAvatarChange = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        try {
            setAvatarSaving(true);
            setNotice("");
            const avatarDataUrl = await fileToDataUrl(file);
            const updatedUser = await updateMyAvatar(avatarDataUrl);
            const nextAvatar = updatedUser.avatarUrl || updatedUser.avatar;

            syncStoredUser(updatedUser);
            setProfile((p) => ({
                ...p,
                avatarUrl: nextAvatar,
                raw: {
                    ...(p?.raw || {}),
                    avatarUrl: nextAvatar,
                    user: {
                        ...(p?.raw?.user || {}),
                        avatar: updatedUser.avatar,
                        avatarUrl: nextAvatar,
                    },
                },
            }));
            setNotice("Đã cập nhật avatar.");
        } catch (err) {
            setNotice(err?.response?.data?.message || err?.message || "Không cập nhật được avatar.");
        } finally {
            setAvatarSaving(false);
        }
    };

    const onPasswordSubmit = (e) => {
        e.preventDefault();
        setNotice("Chưa có API đổi mật khẩu, giao diện đã sẵn sàng để nối backend.");
        setPasswordForm({ current: "", next: "", confirm: "" });
    };

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <div>
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">
                        Hồ sơ cá nhân
                    </h1>
                    <p className="mt-2 text-base font-medium text-slate-500">
                        Quản lý thông tin cá nhân, chuyên môn và tài khoản.
                    </p>
                </div>
            </div>

            {notice ? (
                <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
                    {notice}
                </div>
            ) : null}

            {loading ? (
                <div className="rounded-[28px] border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-400 shadow-sm">
                    Đang tải hồ sơ...
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(420px,1fr)]">
                    <section className="rounded-[30px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
                        <div className="flex items-center justify-between gap-4">
                            <h2 className="text-2xl font-extrabold text-slate-900">Thông tin cá nhân</h2>
                            <button
                                type="button"
                                onClick={() => setEditing((v) => !v)}
                                className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-extrabold text-blue-700 transition hover:bg-blue-100"
                            >
                                {editing ? "Xem hồ sơ" : "Chỉnh sửa"}
                            </button>
                        </div>

                        <div className="mt-8 flex justify-center">
                            <div className="relative">
                                <div className="h-44 w-44 overflow-hidden rounded-full bg-gradient-to-br from-blue-50 to-slate-100 ring-8 ring-slate-100">
                                    {avatar ? (
                                        <img src={avatar} alt={profile?.fullName} className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="grid h-full w-full place-items-center text-4xl font-extrabold text-blue-700">
                                            <FiUser />
                                        </div>
                                    )}
                                </div>
                                <label className="absolute bottom-4 right-1 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-blue-600 text-white shadow-lg transition hover:bg-blue-700">
                                    <FiCamera className="h-5 w-5" />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        disabled={avatarSaving}
                                        onChange={onAvatarChange}
                                    />
                                </label>
                            </div>
                        </div>

                        {!editing ? (
                            <div className="mt-8 space-y-6">
                                <div className="text-center">
                                    <p className="text-2xl font-extrabold text-slate-900">
                                        {formatDoctorNameWithDegree(displayDoctor)}
                                    </p>
                                    <p className="mt-1 text-base font-bold text-blue-700">
                                        {form.specialty || "Bác sĩ chuyên khoa"}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-5">
                                    <InfoRow label="Số điện thoại" value={form.phone} />
                                    <InfoRow label="Email" value={form.email} />
                                    <InfoRow label="Kinh nghiệm" value={`${form.experienceYears || 0} năm`} />
                                    <InfoRow label="Địa chỉ" value={profile?.address} />
                                </div>

                                <div className="border-t border-slate-100 pt-6">
                                    <p className="text-sm font-semibold text-slate-400">Giới thiệu</p>
                                    <p className="mt-2 text-sm leading-7 text-slate-600">
                                        {form.bio || "Chưa có thông tin giới thiệu."}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-8 grid grid-cols-1 gap-5">
                                <Field label="Họ và tên">
                                    <input className={baseInput} value={form.fullName} onChange={update("fullName")} disabled={saving} />
                                </Field>
                                <Field label="Chuyên khoa">
                                    <input className={baseInput} value={form.specialty} onChange={update("specialty")} disabled={saving} />
                                </Field>
                                <Field label="Số năm kinh nghiệm">
                                    <input className={baseInput} value={form.experienceYears} onChange={update("experienceYears")} inputMode="numeric" disabled={saving} />
                                </Field>
                                <Field label="Số điện thoại">
                                    <input className={baseInput} value={form.phone} onChange={update("phone")} disabled={saving} />
                                </Field>
                                <Field label="Email">
                                    <input className={`${baseInput} bg-slate-50`} value={form.email} disabled />
                                </Field>
                                <Field label="Giới thiệu">
                                    <textarea className={baseInput} value={form.bio} onChange={update("bio")} rows={5} disabled={saving} />
                                </Field>
                                <button
                                    type="button"
                                    onClick={onSave}
                                    disabled={saving || !canSave}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <FiSave className="h-4 w-4" />
                                    {saving ? "Đang lưu..." : "Lưu thay đổi"}
                                </button>
                            </div>
                        )}
                    </section>

                    <div className="space-y-6">
                        <section className="rounded-[30px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.05)]">
                            <div className="flex items-center gap-3">
                                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-700">
                                    <FiLock className="h-5 w-5" />
                                </span>
                                <h2 className="text-2xl font-extrabold text-slate-900">Đổi mật khẩu</h2>
                            </div>
                            <form className="mt-6 space-y-5" onSubmit={onPasswordSubmit}>
                                <Field label="Mật khẩu hiện tại">
                                    <input
                                        type="password"
                                        className={baseInput}
                                        placeholder="Nhập mật khẩu hiện tại"
                                        value={passwordForm.current}
                                        onChange={(e) => setPasswordForm((p) => ({ ...p, current: e.target.value }))}
                                    />
                                </Field>
                                <Field label="Mật khẩu mới">
                                    <div className="relative">
                                        <input
                                            type="password"
                                            className={`${baseInput} pr-11`}
                                            placeholder="Nhập mật khẩu mới"
                                            value={passwordForm.next}
                                            onChange={(e) => setPasswordForm((p) => ({ ...p, next: e.target.value }))}
                                        />
                                        <FiEyeOff className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </Field>
                                <Field label="Xác nhận mật khẩu mới">
                                    <div className="relative">
                                        <input
                                            type="password"
                                            className={`${baseInput} pr-11`}
                                            placeholder="Nhập lại mật khẩu mới"
                                            value={passwordForm.confirm}
                                            onChange={(e) => setPasswordForm((p) => ({ ...p, confirm: e.target.value }))}
                                        />
                                        <FiEyeOff className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </Field>
                                <button
                                    type="submit"
                                    className="w-full rounded-2xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                                >
                                    Đổi mật khẩu
                                </button>
                            </form>
                        </section>

                        <section className="rounded-[30px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.05)]">
                            <h2 className="text-2xl font-extrabold text-slate-900">Thông báo</h2>
                            <div className="mt-5 space-y-2">
                                <Toggle
                                    label="Thông báo lịch hẹn mới"
                                    enabled={notifications.appointments}
                                    onClick={() => setNotifications((p) => ({ ...p, appointments: !p.appointments }))}
                                />
                                <Toggle
                                    label="Thông báo phản hồi từ bệnh nhân"
                                    enabled={notifications.feedback}
                                    onClick={() => setNotifications((p) => ({ ...p, feedback: !p.feedback }))}
                                />
                                <Toggle
                                    label="Thông báo hệ thống"
                                    enabled={notifications.system}
                                    onClick={() => setNotifications((p) => ({ ...p, system: !p.system }))}
                                />
                            </div>
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
}
