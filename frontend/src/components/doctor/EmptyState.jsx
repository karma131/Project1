import React from "react";
import { Paper, Typography } from "@mui/material";

export default function EmptyState({ title, desc }) {
    return (
        <Paper
            variant="outlined"
            sx={{
                p: 3,
                borderRadius: 3,
                textAlign: "center",
            }}
        >
            <Typography
                sx={{
                    fontWeight: 600,
                    fontSize: 20,
                    color: "text.primary",
                    letterSpacing: "-0.01em",
                }}
            >
                {title}
            </Typography>

            <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                    mt: 0.5,
                    fontSize: 16,
                    fontWeight: 400,
                }}
            >
                {desc}
            </Typography>
        </Paper>
    );
}