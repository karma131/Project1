import React, { useEffect, useMemo, useState } from "react";
import {
    Box,
    Paper,
    Typography,
    Divider,
    Stack,
    Rating,
    TextField,
    MenuItem,
} from "@mui/material";
import RatingSummary from "../../components/doctor/RatingSummary";
import EmptyState from "../../components/doctor/EmptyState";
import { formatDateTime } from "../../utils/format";
import { getFeedback } from "../../services/doctorApi";

export default function DoctorFeedback() {
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const [star, setStar] = useState("ALL");
    const [q, setQ] = useState("");

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                setLoading(true);
                const res = await getFeedback();
                if (mounted) setRows(res?.items ?? []);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

    const filtered = useMemo(() => {
        let list = rows;
        if (star !== "ALL") list = list.filter((x) => Number(x.rating) === Number(star));
        const keyword = q.trim().toLowerCase();
        if (!keyword) return list;
        return list.filter((x) => {
            const name = String(x?.patient?.user?.fullName || "").toLowerCase();
            const comment = String(x?.comment || "").toLowerCase();
            return name.includes(keyword) || comment.includes(keyword);
        });
    }, [rows, star, q]);

    return (
        <Box className="mx-auto w-full max-w-6xl" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div className="mb-2">
                <h1 className="text-3xl font-extrabold text-slate-900">Phản hồi</h1>
                <p className="mt-1 text-sm text-slate-500">Theo dõi đánh giá của bệnh nhân.</p>
            </div>

            <RatingSummary items={rows} />

            <Paper variant="outlined" sx={{ borderRadius: 3 }}>
                <Box sx={{ p: 2 }}>
                    <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} alignItems={{ md: "center" }}>
                        <Typography fontWeight={900}>Danh sách đánh giá</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <TextField
                            size="small"
                            select
                            label="Lọc sao"
                            value={star}
                            onChange={(e) => setStar(e.target.value)}
                            sx={{ width: { xs: "100%", md: 160 } }}
                        >
                            <MenuItem value="ALL">Tất cả</MenuItem>
                            <MenuItem value="5">5 sao</MenuItem>
                            <MenuItem value="4">4 sao</MenuItem>
                            <MenuItem value="3">3 sao</MenuItem>
                            <MenuItem value="2">2 sao</MenuItem>
                            <MenuItem value="1">1 sao</MenuItem>
                        </TextField>
                        <TextField
                            size="small"
                            placeholder="Tìm theo tên / comment..."
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            sx={{ minWidth: { xs: "100%", md: 320 } }}
                        />
                    </Stack>
                </Box>

                <Divider />

                <Box sx={{ p: 2 }}>
                    {loading ? (
                        <Typography variant="body2" color="text.secondary">Đang tải...</Typography>
                    ) : filtered.length === 0 ? (
                        <EmptyState title="Không có feedback" desc="Chưa có đánh giá phù hợp bộ lọc." />
                    ) : (
                        <Stack spacing={1.5}>
                            {filtered.map((f) => (
                                <Paper key={f.id} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                                        <Typography fontWeight={900}>{f?.patient?.user?.fullName}</Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {formatDateTime(f.createdAt)}
                                        </Typography>
                                    </Stack>
                                    <Rating value={Number(f.rating || 0)} readOnly sx={{ mt: 0.5 }} />
                                    <Typography variant="body2" sx={{ mt: 1 }}>
                                        {f.comment}
                                    </Typography>
                                </Paper>
                            ))}
                        </Stack>
                    )}
                </Box>
            </Paper>
        </Box>
    );
}
