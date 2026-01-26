import React, { useMemo, useState } from "react";

const baseInput =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 " +
  "placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300 " +
  "disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed";

function Field({ label, hint, children, required }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="text-sm font-semibold text-slate-700">{label}</div>
        {required ? (
          <span className="text-[11px] font-semibold text-rose-600">*Bắt buộc</span>
        ) : null}
      </div>
      <div className="mt-2">{children}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}

export default function MedicalRecordForm({ onSubmit, submitting = false }) {
  const [form, setForm] = useState({
    patientProfileId: "",
    diagnosis: "",
    treatmentPlan: "",
    symptoms: "",
    note: "",
    followupDate: "", // yyyy-mm-dd
  });

  const canSubmit = useMemo(() => {
    return String(form.patientProfileId).trim() && String(form.diagnosis).trim();
  }, [form.patientProfileId, form.diagnosis]);

  const update = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();

    onSubmit({
      patientProfileId: Number(form.patientProfileId),
      diagnosis: form.diagnosis,
      treatmentPlan: form.treatmentPlan,
      symptoms: form.symptoms,
      note: form.note,
      followupDate: form.followupDate ? new Date(form.followupDate).toISOString() : undefined,
    });
  };

  return (
    <form onSubmit={submit}>
      {/* Header card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-start justify-between gap-3 p-4">
          <div>
            <div className="text-base font-extrabold text-slate-900">Tạo bệnh án</div>
            <div className="mt-1 text-sm text-slate-500">
              Điền thông tin chẩn đoán và hướng điều trị cho bệnh nhân.
            </div>
          </div>

          <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            Medical Record
          </div>
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Mã hồ sơ bệnh nhân" hint="ID hồ sơ bệnh nhân (patientProfileId)." required>
              <input
                className={baseInput}
                value={form.patientProfileId}
                onChange={update("patientProfileId")}
                placeholder="Ví dụ: 11"
                disabled={submitting}
                inputMode="numeric"
              />
            </Field>

            <Field label="Ngày tái khám" hint="Tuỳ chọn">
              <input
                className={baseInput}
                type="date"
                value={form.followupDate}
                onChange={update("followupDate")}
                disabled={submitting}
              />
            </Field>

            <div className="md:col-span-2">
              <Field label="Chuẩn đoán" hint="Ví dụ: Thiếu ngủ, stress..." required>
                <input
                  className={baseInput}
                  value={form.diagnosis}
                  onChange={update("diagnosis")}
                  placeholder="Nhập chuẩn đoán..."
                  disabled={submitting}
                />
              </Field>
            </div>

            <div className="md:col-span-2">
              <Field label="Hướng điều trị / Chỉ định" hint="Ví dụ: Uống thuốc theo đơn + nghỉ ngơi...">
                <textarea
                  className={baseInput}
                  value={form.treatmentPlan}
                  onChange={update("treatmentPlan")}
                  placeholder="Nhập hướng điều trị..."
                  disabled={submitting}
                  rows={3}
                />
              </Field>
            </div>

            <div className="md:col-span-2">
              <Field label="Triệu chứng" hint="Tuỳ chọn">
                <textarea
                  className={baseInput}
                  value={form.symptoms}
                  onChange={update("symptoms")}
                  placeholder="Mô tả triệu chứng..."
                  disabled={submitting}
                  rows={3}
                />
              </Field>
            </div>

            <div className="md:col-span-2">
              <Field label="Ghi chú" hint="Ghi chú nội bộ (tuỳ chọn)">
                <textarea
                  className={baseInput}
                  value={form.note}
                  onChange={update("note")}
                  placeholder="Nhập ghi chú..."
                  disabled={submitting}
                  rows={3}
                />
              </Field>
            </div>
          </div>

          {/* Footer actions */}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="submit"
              disabled={submitting || !canSubmit}
              className={[
                "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold",
                "bg-slate-900 text-white hover:bg-slate-800 transition active:scale-[0.99]",
                "disabled:opacity-60 disabled:cursor-not-allowed",
                "sm:min-w-[160px]",
              ].join(" ")}
            >
              {submitting ? "Đang lưu..." : "Lưu bệnh án"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
