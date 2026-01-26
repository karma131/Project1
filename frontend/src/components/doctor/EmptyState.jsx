import React from "react";
import { Paper, Typography } from "@mui/material";

export default function EmptyState({ title, desc }) {
    return (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, textAlign: "center" }}>
            <Typography fontWeight={900}>{title}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {desc}
            </Typography>
        </Paper>
    );
}
