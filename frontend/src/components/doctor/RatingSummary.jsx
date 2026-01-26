import React, { useMemo } from "react";
import { Paper, Typography, Stack, Rating } from "@mui/material";

export default function RatingSummary({ items }) {
    const avg = useMemo(() => {
        if (!items?.length) return 0;
        const sum = items.reduce((acc, x) => acc + Number(x.rating || 0), 0);
        return Math.round((sum / items.length) * 10) / 10;
    }, [items]);

    return (
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
            <Stack spacing={0.5}>
                <Typography fontWeight={900}>Điểm trung bình</Typography>
                <Stack direction="row" spacing={1.2} alignItems="center">
                    <Typography variant="h4" fontWeight={900}>{avg}</Typography>
                    <Rating value={avg} precision={0.5} readOnly />
                    <Typography variant="body2" color="text.secondary">
                        ({items?.length || 0} đánh giá)
                    </Typography>
                </Stack>
            </Stack>
        </Paper>
    );
}
