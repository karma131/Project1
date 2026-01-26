// src/components/doctor/PatientTable.jsx
import React from "react";
import { formatDate } from "../../utils/format";

function calcAge(dob) {
    if (!dob) return "-";
    const d = new Date(dob);
    const diff = Date.now() - d.getTime();
    return new Date(diff).getUTCFullYear() - 1970;
}

function genderLabel(g) {
    if (g === "MALE") return "Nam";
    if (g === "FEMALE") return "Nữ";
    return "Khác";
}

export default function PatientTable({ rows = [], onOpen }) {
    const safeRows = Array.isArray(rows)
        ? rows
        : rows?.data ?? rows?.items ?? [];

    return (
        <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
                <tr className="[&>th]:py-3 [&>th]:px-4 text-left">
                    <th className="w-[35%]">Họ tên</th>
                    <th className="w-[15%]">Giới tính</th>
                    <th className="w-[15%]">Tuổi</th>
                    <th className="w-[35%]">Lần khám gần nhất</th>
                </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
                {safeRows.map((p) => (
                    <tr
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpen(p)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") onOpen(p);
                        }}
                        className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                    >
                        <td className="px-4 py-3 font-medium text-slate-900">
                            {p.fullName}
                        </td>

                        <td className="px-4 py-3 text-slate-700">
                            {genderLabel(p.gender)}
                        </td>

                        <td className="px-4 py-3 text-slate-700">
                            {p.dob ? calcAge(p.dob) : "-"}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                            {p.lastVisit ? formatDate(p.lastVisit) : "—"}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
