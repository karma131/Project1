import { FiMoreVertical } from "react-icons/fi";

export function formatNumber(value) {
  return new Intl.NumberFormat("vi-VN").format(Number(value || 0));
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function WidgetCard({ title, icon: Icon, action = true, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-white/80 bg-white p-4 shadow-[0_18px_44px_rgba(15,23,42,0.08)] ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {Icon ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600">
              <Icon size={16} />
            </span>
          ) : null}
          <h2 className="truncate text-sm font-extrabold text-slate-900">{title}</h2>
        </div>
        {action ? (
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Tùy chọn"
          >
            <FiMoreVertical size={16} />
          </button>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function MetricCard({ title, value, subtitle, icon: Icon, color = "emerald", progress = 72 }) {
  const colorMap = {
    emerald: "from-emerald-500 to-teal-400 text-emerald-600 bg-emerald-50 border-emerald-200",
    cyan: "from-cyan-500 to-sky-400 text-cyan-600 bg-cyan-50 border-cyan-200",
    violet: "from-violet-500 to-indigo-400 text-violet-600 bg-violet-50 border-violet-200",
    rose: "from-rose-500 to-red-400 text-rose-600 bg-rose-50 border-rose-200",
  };
  const classes = colorMap[color] || colorMap.emerald;

  return (
    <WidgetCard title={title} icon={Icon}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-4xl font-black leading-none text-slate-950">{value}</p>
          <p className="mt-2 text-xs font-semibold text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full bg-gradient-to-r ${classes.split(" ").slice(0, 2).join(" ")}`} style={{ width: `${Math.min(100, Math.max(8, progress))}%` }} />
      </div>
    </WidgetCard>
  );
}

export function Donut({ value = 0, segments = [], label = "Tỷ lệ hoàn thành" }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#eef2f7" strokeWidth="11" />
          {segments.map((segment) => {
            const dash = (Number(segment.value || 0) / 100) * circumference;
            const node = (
              <circle
                key={segment.label}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash + 8;
            return node;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-sm font-semibold text-slate-400">{label}</span>
          <span className="text-3xl font-black text-slate-950">{value}%</span>
        </div>
      </div>
      <div
        className="mt-4 grid w-full gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(segments.length, 1), 5)}, minmax(0, 1fr))` }}
      >
        {segments.map((segment) => (
          <div key={segment.label} className="text-center">
            <span className="mx-auto mb-1 block h-2 w-2 rounded-full" style={{ backgroundColor: segment.color }} />
            <p className="text-xs font-bold text-slate-600">{segment.label}</p>
            <p className="text-[11px] text-slate-400">{Math.round(segment.value)}% tổng lịch</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AreaChart({ labels = [], values = [], suffix = "" }) {
  const width = 640;
  const height = 280;
  const pad = 34;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(1, max - min);
  const points = values.map((value, index) => {
    const x = pad + (index * (width - pad * 2)) / Math.max(1, values.length - 1);
    const y = height - pad - ((value - min) / span) * (height - pad * 2);
    return [x, y];
  });
  const line = points.map(([x, y], index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
  const area = `${line} L ${width - pad} ${height - pad} L ${pad} ${height - pad} Z`;

  return (
    <div className="h-[300px] w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full">
        <defs>
          <linearGradient id="dashboardArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((step) => {
          const y = pad + (step * (height - pad * 2)) / 4;
          const value = Math.round(max - (step * span) / 4);
          return (
            <g key={step}>
              <line x1={pad} x2={width - pad} y1={y} y2={y} stroke="#d9dee8" strokeDasharray="2 3" />
              <text x="4" y={y + 4} className="fill-slate-400 text-[11px] font-semibold">
                {formatNumber(value)}{suffix}
              </text>
            </g>
          );
        })}
        {labels.map((label, index) => {
          const x = pad + (index * (width - pad * 2)) / Math.max(1, labels.length - 1);
          return (
            <text key={`${label}-${index}`} x={x} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[11px] font-semibold">
              {label}
            </text>
          );
        })}
        <path d={area} fill="url(#dashboardArea)" />
        <path d={line} fill="none" stroke="#0f9f79" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r="3" fill="#0f9f79" stroke="white" strokeWidth="2" />
        ))}
      </svg>
    </div>
  );
}

export function StatusBadge({ active = true, label }) {
  return (
    <span className={`inline-flex min-w-[82px] justify-center rounded-md px-3 py-1.5 text-xs font-bold ${
      active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"
    }`}>
      {label || (active ? "Hoạt động" : "Tạm dừng")}
    </span>
  );
}
