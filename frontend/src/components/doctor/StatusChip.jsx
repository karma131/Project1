import React from "react";
import { Chip } from "@mui/material";

const map = {
    PENDING: { label: "Chờ xác nhận", color: "warning" },
    SCHEDULED: { label: "Đã lên lịch", color: "info" },
    CONFIRMED: { label: "Đã xác nhận", color: "success" },
    CHECKED_IN: { label: "Đã tiếp nhận", color: "info" },
    "CHECKED-IN": { label: "Đã tiếp nhận", color: "info" },
    COMPLETED: { label: "Hoàn thành", color: "primary" },
    CANCELLED: { label: "Đã hủy", color: "error" },
    CANCELED: { label: "Đã hủy", color: "error" },
    CANCELLED_BY_DOCTOR: { label: "Bác sĩ hủy", color: "error" },
    CANCELLED_BY_PATIENT: { label: "Bệnh nhân hủy", color: "error" },
    NO_SHOW: { label: "Không đến", color: "default" },
};

export default function StatusChip({ status }) {
    const info = map[String(status || "").toUpperCase()] || { label: status || "-", color: "default" };
    return <Chip size="small" label={info.label} color={info.color} variant="outlined" />;
}
