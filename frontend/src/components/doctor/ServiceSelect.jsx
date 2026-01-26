import { useEffect, useState } from "react";
import { searchServices } from "../../services/doctorApi";

export default function ServiceSelect({ value, onChange }) {
  const [keyword, setKeyword] = useState("");
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);
      const res = await searchServices(keyword);
      if (mounted) setItems(res);
      setLoading(false);
    };

    load();
    return () => {
      mounted = false;
    };
  }, [keyword]);

  return (
    <div className="relative w-full">
      <input
        value={value ? value.name : keyword}
        onChange={(e) => {
          setKeyword(e.target.value);
          onChange(null);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Tìm dịch vụ..."
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm
                   focus:outline-none focus:ring-4 focus:ring-slate-200"
      />

      {open && (
        <div className="absolute z-30 mt-1 w-full max-h-64 overflow-auto
                        rounded-xl border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <div className="p-3 text-sm text-slate-500">Đang tải...</div>
          ) : items.length === 0 ? (
            <div className="p-3 text-sm text-slate-500">Không có dịch vụ</div>
          ) : (
            items.map((s) => (
              <div
                key={s.id}
                onClick={() => {
                  onChange(s);
                  setKeyword("");
                  setOpen(false);
                }}
                className="cursor-pointer px-3 py-2 text-sm hover:bg-slate-50"
              >
                <div className="font-medium text-slate-900">
                  {s.name}
                </div>
                <div className="text-xs text-slate-500">
                  {Number(s.price).toLocaleString()} đ
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
