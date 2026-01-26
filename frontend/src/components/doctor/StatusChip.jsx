import React from "react";
import { Chip } from "@mui/material";

const map = {
    PENDING: { label: "Chờ xác nhận", color: "warning" },
    CONFIRMED: { label: "Đã xác nhận", color: "success" },
    COMPLETED: { label: "Hoàn thành", color: "primary" },
    CANCELLED_BY_DOCTOR: { label: "Bác sĩ hủy", color: "error" },
    CANCELLED_BY_PATIENT: { label: "Bệnh nhân hủy", color: "error" },
    NO_SHOW: { label: "Không đến", color: "default" },
};

export default function StatusChip({ status }) {
    const info = map[String(status || "").toUpperCase()] || { label: status || "-", color: "default" };
    return <Chip size="small" label={info.label} color={info.color} variant="outlined" />;
}
