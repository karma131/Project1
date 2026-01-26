import React, { useEffect, useMemo, useState } from "react";

function Label({ children, required = false }) {
    return (
        <div className="text-sm font-semibold text-slate-700">
            {children}
            {required ? <span className="ml-1 text-rose-500">*</span> : null}
        </div>
    );
}

function Help({ children }) {
    if (!children) return null;
    return <div className="mt-1 text-xs text-slate-500">{children}</div>;
}

function Input({ className = "", ...props }) {
    return (
        <input
            {...props}
            className={[
                "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900",
                "placeholder:text-slate-400",
                "focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300",
                "disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed",
                className,
            ].join(" ")}
        />
    );
}

function Textarea({ className = "", ...props }) {
    return (
        <textarea
            {...props}
            className={[
                "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900",
                "placeholder:text-slate-400",
                "focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300",
                "disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed",
                className,
            ].join(" ")}
        />
    );
}

function Button({ variant = "primary", className = "", ...props }) {
    const base =
        "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed";
    const styles =
        variant === "ghost"
            ? "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            : "bg-slate-900 text-white hover:bg-slate-800";
    return <button {...props} className={[base, styles, className].join(" ")} />;
}

export default function MedicalRecordForm({
    onSubmit,
    submitting = false,
    patientProfileId,
    patientName,
    hidePatientField = false,
    initialValues,
}) {
    const init = useMemo(() => {
        const v = initialValues || {};
        return {
            diagnosis: v.diagnosis ?? "",
            treatmentPlan: v.treatmentPlan ?? "",
            symptoms: v.symptoms ?? "",
            note: v.note ?? "",
            followupDate: v.followupDate ?? "",
        };
    }, [initialValues]);

    const [form, setForm] = useState(init);
    useEffect(() => {
        setForm(init);
    }, [init]);

    const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

    const canSubmit = useMemo(() => {
        const hasPatient = hidePatientField ? true : Boolean(patientProfileId);
        return hasPatient && String(form.diagnosis || "").trim().length > 0;
    }, [hidePatientField, patientProfileId, form.diagnosis]);

    const submit = async (e) => {
        e?.preventDefault?.();
        if (!canSubmit || submitting) return;

        if (typeof onSubmit !== "function") {
            console.error("MedicalRecordForm: onSubmit is not a function");
            return;
        }

        await onSubmit({
            patientProfileId: patientProfileId ? Number(patientProfileId) : undefined,
            diagnosis: String(form.diagnosis || "").trim(),
            treatmentPlan: form.treatmentPlan ?? "",
            symptoms: form.symptoms ?? "",
            note: form.note ?? "",
            followupDate: form.followupDate || "",
        });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            {!hidePatientField ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-xs font-semibold uppercase text-slate-500">
                        Bệnh nhân
                    </div>
                    <div className="mt-1 text-sm text-slate-800">
                        {patientName ? <b>{patientName}</b> : null}
                        {patientName ? " · " : null}
                        Hồ sơ:{" "}
                        <span className="font-semibold">
                            {patientProfileId ?? "-"}
                        </span>
                    </div>
                </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <Label>Ngày tái khám</Label>
                    <Input
                        type="datetime-local"
                        value={form.followupDate}
                        onChange={set("followupDate")}
                        disabled={submitting}
                    />
                    <Help>Chọn ngày/giờ hẹn tái khám nếu cần.</Help>
                </div>

                <div className="md:col-span-2">
                    <Label required>Chuẩn đoán</Label>
                    <Input
                        value={form.diagnosis}
                        onChange={set("diagnosis")}
                        placeholder="Ví dụ: Rối loạn tiêu hóa / Thiếu ngủ, stress..."
                        disabled={submitting}
                    />
                </div>

                <div className="md:col-span-2">
                    <Label>Hướng điều trị / Chỉ định</Label>
                    <Textarea
                        value={form.treatmentPlan}
                        onChange={set("treatmentPlan")}
                        placeholder="Ví dụ: Uống thuốc theo đơn + nghỉ ngơi..."
                        disabled={submitting}
                        rows={3}
                    />
                </div>

                <div className="md:col-span-2">
                    <Label>Triệu chứng</Label>
                    <Textarea
                        value={form.symptoms}
                        onChange={set("symptoms")}
                        placeholder="Mô tả triệu chứng nếu có..."
                        disabled={submitting}
                        rows={3}
                    />
                </div>

                <div className="md:col-span-2">
                    <Label>Ghi chú</Label>
                    <Textarea
                        value={form.note}
                        onChange={set("note")}
                        placeholder="Ghi chú nội bộ (tuỳ chọn)..."
                        disabled={submitting}
                        rows={3}
                    />
                </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                <Button
                    type="submit"
                    disabled={submitting || !canSubmit}
                    className="sm:min-w-[160px]"
                >
                    {submitting ? "Đang lưu..." : "Lưu bệnh án"}
                </Button>
            </div>
        </form>
    );
}
