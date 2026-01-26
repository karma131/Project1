import React, { useEffect, useState } from "react";
import {
    Box,
    Paper,
    Typography,
    Divider,
    Stack,
    Button,
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate, useParams } from "react-router-dom";
import { getDoctorPatientDetail } from "../../services/doctorApi";
import StatusChip from "../../components/doctor/StatusChip";
import EmptyState from "../../components/doctor/EmptyState";
import { formatDateTime } from "../../utils/format";

export default function DoctorPatientDetail() {
    const navigate = useNavigate();
    const { patientId } = useParams();
    const [loading, setLoading] = useState(true);
    const [detail, setDetail] = useState(null);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                setLoading(true);
                const res = await getDoctorPatientDetail(patientId);
                if (mounted) setDetail(res);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, [patientId]);

    const p = detail?.patient;

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="h5" fontWeight={900}>
                    Hồ sơ bệnh nhân
                </Typography>
                <Button startIcon={<ArrowBackIcon />} variant="outlined" onClick={() => navigate(-1)}>
                    Quay lại
                </Button>
            </Stack>

            <Paper variant="outlined" sx={{ borderRadius: 3 }}>
                <Box sx={{ p: 2 }}>
                    {loading ? (
                        <Typography variant="body2" color="text.secondary">Đang tải...</Typography>
                    ) : !p ? (
                        <EmptyState title="Không tìm thấy bệnh nhân" desc="Kiểm tra lại patientId hoặc dữ liệu backend." />
                    ) : (
                        <Box>
                            <Typography fontWeight={900} variant="h6">{p.fullName}</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                Giới tính: {p.gender} • Ngày sinh: {p.dob}
                            </Typography>
                        </Box>
                    )}
                </Box>

                <Divider />

                <Box sx={{ p: 2 }}>
                    <Typography fontWeight={900}>Lịch hẹn</Typography>
                    {!detail?.appointments?.length ? (
                        <Box sx={{ mt: 1.5 }}>
                            <EmptyState title="Chưa có lịch hẹn" desc="Lịch sử hẹn sẽ hiển thị ở đây." />
                        </Box>
                    ) : (
                        <Table size="small" sx={{ mt: 1 }}>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Thời gian</TableCell>
                                    <TableCell>Lý do</TableCell>
                                    <TableCell>Trạng thái</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {detail.appointments.map((a) => (
                                    <TableRow key={a.id} hover>
                                        <TableCell>{formatDateTime(a.scheduledAt)}</TableCell>
                                        <TableCell>{a.reason}</TableCell>
                                        <TableCell><StatusChip status={a.status} /></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </Box>

                <Divider />

                <Box sx={{ p: 2 }}>
                    <Typography fontWeight={900}>Bệnh án</Typography>
                    {!detail?.records?.length ? (
                        <Box sx={{ mt: 1.5 }}>
                            <EmptyState title="Chưa có bệnh án" desc="Bệnh án sẽ hiển thị ở đây." />
                        </Box>
                    ) : (
                        <Table size="small" sx={{ mt: 1 }}>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Ngày tạo</TableCell>
                                    <TableCell>Chuẩn đoán</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {detail.records.map((r) => (
                                    <TableRow key={r.id} hover>
                                        <TableCell>{formatDateTime(r.createdAt)}</TableCell>
                                        <TableCell>{r.diagnosis}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </Box>
            </Paper>
        </Box>
    );
}
