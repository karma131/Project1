import React from "react";
import { Paper, Typography, Box } from "@mui/material";

export default function StatCard({ title, value, icon }) {
    return (
        <Paper
            variant="outlined"
            sx={{
                p: 2,
                borderRadius: 4,
                borderColor: "divider",
                bgcolor: "background.paper",
                transition: "transform .15s ease, box-shadow .15s ease",
                "&:hover": {
                    transform: "translateY(-2px)",
                    boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
                },
            }}
        >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                    sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        bgcolor: "action.hover",
                        color: "text.primary",
                        flex: "0 0 auto",
                    }}
                >
                    {icon}
                </Box>

                <Box sx={{ flexGrow: 1 }}>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        fontWeight={700}
                        sx={{ lineHeight: 1.2 }}
                    >
                        {title}
                    </Typography>
                    <Typography variant="h5" fontWeight={900} sx={{ mt: 0.5 }}>
                        {value}
                    </Typography>
                </Box>
            </Box>
        </Paper>
    );
}
