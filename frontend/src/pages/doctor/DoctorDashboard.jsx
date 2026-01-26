import React, { useEffect, useMemo, useState } from "react";
import {
    Box,
    Paper,
    Typography,
    Divider,
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
    Button,
    Stack,
    Grid,
} from "@mui/material";
import TodayIcon from "@mui/icons-material/Today";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import CancelIcon from "@mui/icons-material/Cancel";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { useNavigate } from "react-router-dom";
import { LineChart, BarChart } from "@mui/x-charts";

import StatCard from "../../components/doctor/StatCard";
import StatusChip from "../../components/doctor/StatusChip";
import EmptyState from "../../components/doctor/EmptyState";
import { formatDateTime } from "../../utils/format";
import { getDoctorDashboard } from "../../services/doctorApi";

function Section({ title, subtitle, action, children }) {
    return (
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 4,
                overflow: "hidden",
                borderColor: "divider",
                bgcolor: "background.paper",
            }}
        >
            <Box sx={{ p: 2.25 }}>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography fontWeight={900}>{title}</Typography>
                        {subtitle ? (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {subtitle}
                            </Typography>
                        ) : null}
                    </Box>
                    {action ? <Box sx={{ pt: 0.25 }}>{action}</Box> : null}
                </Stack>
            </Box>
            <Divider />
            <Box sx={{ p: 2.25 }}>{children}</Box>
        </Paper>
    );
}

export default function DoctorDashboard() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                setLoading(true);
                const res = await getDoctorDashboard({ limit: 200 });
                if (mounted) setData(res);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

    const stats = useMemo(
        () => data?.stats || { today: 0, pending: 0, completed: 0, cancelled: 0 },
        [data]
    );
    const appts = useMemo(() => data?.appointments || [], [data]);

    const perf = useMemo(() => {
        const completed = appts.filter((a) => String(a.status).toUpperCase() === "COMPLETED");
        const now = new Date();

        let day = 0;
        let week = 0;
        let month = 0;

        for (const a of completed) {
            const d = new Date(a.scheduledAt);
            if (d.toDateString() === now.toDateString()) day += 1;

            const diffDays = (now - d) / 86400000;
            if (diffDays <= 7) week += 1;

            if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
                month += 1;
            }
        }

        return { day, week, month };
    }, [appts]);

    const returnRate = useMemo(() => {
        const completed = appts.filter((a) => String(a.status).toUpperCase() === "COMPLETED");
        const map = new Map();

        for (const a of completed) {
            const pid = a.patientProfileId ?? a.patientId;
            if (!pid) continue;
            map.set(pid, (map.get(pid) || 0) + 1);
        }

        const totalPatients = map.size;
        const returnPatients = [...map.values()].filter((x) => x > 1).length;

        return totalPatients ? Math.round((returnPatients / totalPatients) * 100) : 0;
    }, [appts]);

    const chartByDay = useMemo(() => {
        const completed = appts.filter((a) => String(a.status).toUpperCase() === "COMPLETED");
        const map = new Map();

        for (const a of completed) {
            const d = new Date(a.scheduledAt);
            const key = d.toLocaleDateString("vi-VN"); // dd/mm/yyyy
            map.set(key, (map.get(key) || 0) + 1);
        }

        const sorted = [...map.entries()].sort((a, b) => {
            const [da, ma, ya] = a[0].split("/").map(Number);
            const [db, mb, yb] = b[0].split("/").map(Number);
            return new Date(ya, ma - 1, da) - new Date(yb, mb - 1, db);
        });

        const last14 = sorted.slice(-14);

        return {
            labels: last14.map(([date]) => date),
            values: last14.map(([, count]) => count),
        };
    }, [appts]);

    const chartByHour = useMemo(() => {
        const completed = appts.filter((a) => String(a.status).toUpperCase() === "COMPLETED");
        const hours = Array(24).fill(0);

        for (const a of completed) {
            const h = new Date(a.scheduledAt).getHours();
            hours[h] += 1;
        }

        const labels = [];
        const values = [];

        for (let i = 0; i < 24; i += 1) {
            if (hours[i] > 0) {
                labels.push(`${i}h`);
                values.push(hours[i]);
            }
        }

        return { labels, values };
    }, [appts]);

    const topReasons = useMemo(() => {
        const map = new Map();

        for (const a of appts) {
            const reason = String(a.reason || "").trim();
            if (!reason) continue;
            map.set(reason, (map.get(reason) || 0) + 1);
        }

        return [...map.entries()]
            .map(([reason, count]) => ({ reason, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [appts]);

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Paper
                variant="outlined"
                sx={{
                    borderRadius: 4,
                    p: 2.5,
                    borderColor: "divider",
                    background:
                        "linear-gradient(135deg, rgba(99,102,241,0.10) 0%, rgba(16,185,129,0.08) 50%, rgba(59,130,246,0.08) 100%)",
                }}
            >
                <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} spacing={1.5}>
                    <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h5" fontWeight={950}>
                            Tổng quan & Hiệu suất cá nhân
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Theo dõi số ca khám, tỷ lệ quay lại, giờ cao điểm và lý do khám phổ biến.
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={1}>
                        <Paper
                            variant="outlined"
                            sx={{
                                px: 1.5,
                                py: 1,
                                borderRadius: 3,
                                borderColor: "divider",
                                bgcolor: "background.paper",
                            }}
                        >
                            <Stack direction="row" alignItems="center" spacing={1}>
                                <TrendingUpIcon fontSize="small" />
                                <Typography variant="body2" fontWeight={800}>
                                    Quay lại: {returnRate}%
                                </Typography>
                            </Stack>
                        </Paper>
                    </Stack>
                </Stack>
            </Paper>

            {/* KPI tổng quan */}
            <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="Cuộc hẹn hôm nay" value={stats.today} icon={<TodayIcon />} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="Đang chờ" value={stats.pending} icon={<PendingActionsIcon />} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="Hoàn thành" value={stats.completed} icon={<TaskAltIcon />} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="Đã hủy" value={stats.cancelled} icon={<CancelIcon />} />
                </Grid>
            </Grid>

            {/* KPI hiệu suất */}
            <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="BN hôm nay" value={perf.day} icon={<TodayIcon />} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="BN tuần này" value={perf.week} icon={<TodayIcon />} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="BN tháng này" value={perf.month} icon={<TodayIcon />} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatCard title="Tỷ lệ quay lại" value={`${returnRate}%`} icon={<TaskAltIcon />} />
                </Grid>
            </Grid>

            {/* Charts */}
            <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                    <Section
                        title="Số bệnh nhân theo ngày"
                        subtitle="14 ngày gần nhất (tính theo lịch hoàn thành)."
                    >
                        {chartByDay.labels.length === 0 ? (
                            <EmptyState title="Chưa có dữ liệu" desc="Chưa có lịch khám hoàn thành." />
                        ) : (
                            <LineChart
                                height={320}
                                xAxis={[
                                    {
                                        data: chartByDay.labels,
                                        scaleType: "point",
                                    },
                                ]}
                                series={[
                                    {
                                        data: chartByDay.values,
                                        label: "Số BN",
                                        showMark: false,
                                    },
                                ]}
                                yAxis={[{ min: 0 }]}
                                grid={{ horizontal: true, vertical: false }}
                                margin={{ left: 48, right: 16, top: 16, bottom: 32 }}
                            />
                        )}
                    </Section>
                </Grid>

                <Grid size={{ xs: 12, md: 6 }}>
                    <Section
                        title="Giờ cao điểm"
                        subtitle="Phân bố số lượt khám theo giờ (lịch hoàn thành)."
                    >
                        {chartByHour.labels.length === 0 ? (
                            <EmptyState title="Chưa có dữ liệu" desc="Chưa có lịch khám hoàn thành." />
                        ) : (
                            <BarChart
                                height={320}
                                xAxis={[
                                    {
                                        data: chartByHour.labels,
                                        scaleType: "band",
                                    },
                                ]}
                                series={[
                                    {
                                        data: chartByHour.values,
                                        label: "Số lượt",
                                    },
                                ]}
                                yAxis={[{ min: 0 }]}
                                grid={{ horizontal: true, vertical: false }}
                                margin={{ left: 48, right: 16, top: 16, bottom: 32 }}
                            />
                        )}
                    </Section>
                </Grid>
            </Grid>

            {/* Top reasons */}
            <Section
                title="Lý do khám phổ biến"
                subtitle="Top 5 lý do được đặt lịch nhiều nhất."
            >
                {topReasons.length === 0 ? (
                    <EmptyState title="Chưa có dữ liệu" desc="Chưa có lý do khám từ lịch hẹn." />
                ) : (
                    <Paper
                        variant="outlined"
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            borderColor: "divider",
                        }}
                    >
                        <Table size="small">
                            <TableHead>
                                <TableRow sx={{ bgcolor: "action.hover" }}>
                                    <TableCell sx={{ fontWeight: 900 }}>Lý do</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 900 }}>
                                        Số lượt
                                    </TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {topReasons.map((r) => (
                                    <TableRow key={r.reason} hover>
                                        <TableCell>{r.reason}</TableCell>
                                        <TableCell align="right">{r.count}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Paper>
                )}
            </Section>

            {/* Lịch gần nhất */}
            <Section
                title="Lịch gần nhất"
                subtitle="Danh sách các cuộc hẹn sắp diễn ra."
                action={
                    <Button onClick={() => navigate("/doctor/appointments")} variant="outlined" sx={{ borderRadius: 3 }}>
                        Xem tất cả
                    </Button>
                }
            >
                {loading ? (
                    <Typography variant="body2" color="text.secondary">
                        Đang tải...
                    </Typography>
                ) : appts.length === 0 ? (
                    <EmptyState
                        title="Chưa có lịch hẹn"
                        desc="Khi có cuộc hẹn mới, danh sách sẽ hiển thị ở đây."
                    />
                ) : (
                    <Paper
                        variant="outlined"
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            borderColor: "divider",
                        }}
                    >
                        <Table size="small">
                            <TableHead>
                                <TableRow sx={{ bgcolor: "action.hover" }}>
                                    <TableCell sx={{ fontWeight: 900 }}>Thời gian</TableCell>
                                    <TableCell sx={{ fontWeight: 900 }}>Bệnh nhân</TableCell>
                                    <TableCell sx={{ fontWeight: 900 }}>Lý do</TableCell>
                                    <TableCell sx={{ fontWeight: 900 }}>Trạng thái</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {appts.slice(0, 6).map((a) => (
                                    <TableRow key={a.id} hover>
                                        <TableCell>{formatDateTime(a.scheduledAt)}</TableCell>
                                        <TableCell>{a.patientName}</TableCell>
                                        <TableCell>{a.reason}</TableCell>
                                        <TableCell><StatusChip status={a.status} /></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Paper>
                )}
            </Section>
        </Box>
    );
}
