import { useEffect, useMemo, useState } from "react";
import {
  getMedicalRecordServices,
  addMedicalRecordService,
  removeMedicalRecordService,
} from "../../services/doctorApi";
import ServiceSelect from "./ServiceSelect";
import { confirmAction } from "../../utils/uiFeedback";

export default function MedicalRecordServices({
  medicalRecordId,
  draftItems = [],
  onDraftChange,
}) {
  const [items, setItems] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);

  const isDraft = !medicalRecordId; 

  const displayItems = useMemo(() => {
    return isDraft ? (draftItems || []) : (items || []);
  }, [isDraft, draftItems, items]);

  const load = async () => {
    if (isDraft) return;
    setLoading(true);
    try {
      const data = await getMedicalRecordServices(medicalRecordId);
      setItems(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (medicalRecordId) load();
  }, [medicalRecordId]);

  const add = async () => {
    if (!selectedService || Number(quantity) <= 0) return;

    const payload = {
      serviceId: selectedService.id,
      quantity: Number(quantity),
      service: selectedService,
      unitPrice: selectedService.price ?? selectedService.unitPrice ?? 0,
      lineTotal:
        Number(quantity) *
        Number(selectedService.price ?? selectedService.unitPrice ?? 0),
    };

    if (isDraft) {
      const next = [...(draftItems || [])];
      const idx = next.findIndex((x) => Number(x.serviceId) === Number(payload.serviceId));
      if (idx >= 0) {
        const newQty = Number(next[idx].quantity || 0) + Number(payload.quantity || 0);
        const unitPrice = Number(next[idx].unitPrice ?? payload.unitPrice ?? 0);
        next[idx] = {
          ...next[idx],
          quantity: newQty,
          unitPrice,
          lineTotal: newQty * unitPrice,
          service: next[idx].service || payload.service,
        };
      } else {
        next.push(payload);
      }

      onDraftChange?.(next);
    } else {
      await addMedicalRecordService(medicalRecordId, {
        serviceId: payload.serviceId,
        quantity: payload.quantity,
      });
      await load();
    }

    setSelectedService(null);
    setQuantity(1);
  };

  const remove = async (sid) => {
    const confirmed = await confirmAction({
      title: "Xóa dịch vụ",
      message: "Dịch vụ này sẽ được gỡ khỏi bệnh án.",
      confirmText: "Xóa dịch vụ",
    });
    if (!confirmed) return;

    if (isDraft) {
      const next = (draftItems || []).filter(
        (x) => Number(x.serviceId) !== Number(sid)
      );
      onDraftChange?.(next);
    } else {
      await removeMedicalRecordService(medicalRecordId, sid);
      await load();
    }
  };

  return (
    <div className="mt-6">
      <div className="text-sm font-extrabold text-slate-900 mb-2">
        Dịch vụ & chi phí
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Đang tải dịch vụ...</div>
      ) : displayItems.length === 0 ? (
        <div className="text-sm text-slate-500">Chưa có dịch vụ</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left">Dịch vụ</th>
                <th className="px-3 py-2 text-right">SL</th>
                <th className="px-3 py-2 text-right">Đơn giá</th>
                <th className="px-3 py-2 text-right">Thành tiền</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y">
              {displayItems.map((s) => (
                <tr key={s.serviceId}>
                  <td className="px-3 py-2">{s.service?.name || s.serviceName || "-"}</td>
                  <td className="px-3 py-2 text-right">{s.quantity}</td>
                  <td className="px-3 py-2 text-right">
                    {Number(s.unitPrice || 0).toLocaleString()} đ
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {Number(s.lineTotal || 0).toLocaleString()} đ
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => remove(s.serviceId)}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2">
        <ServiceSelect value={selectedService} onChange={setSelectedService} />

        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="rounded-xl border px-3 py-2 text-sm"
        />

        <button
          onClick={add}
          disabled={!selectedService}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Thêm dịch vụ
        </button>
      </div>
    </div>
  );
}
