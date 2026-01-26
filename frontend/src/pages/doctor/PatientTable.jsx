import React from "react";
import {
    Table,
    TableHead,
    TableRow,
    TableCell,
    TableBody,
    IconButton,
    Tooltip,
} from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { formatDate } from "../../utils/format";

function calcAge(dob) {
    if (!dob) return "";
    const d = new Date(dob);
    const diff = Date.now() - d.getTime();
    const age = new Date(diff).getUTCFullYear() - 1970;
    return age;
}

export default function PatientTable({ rows, onOpen }) {
    return (
        <Table>
            <TableHead>
                <TableRow>
                    <TableCell>Tên</TableCell>
                    <TableCell>Giới tính</TableCell>
                    <TableCell>Tuổi</TableCell>
                    <TableCell>Lần khám gần nhất</TableCell>
                    <TableCell align="right">Chi tiết</TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.map((p) => (
                    <TableRow key={p.id} hover>
                        <TableCell>{p.fullName}</TableCell>
                        <TableCell>{p.gender}</TableCell>
                        <TableCell>{calcAge(p.dob)}</TableCell>
                        <TableCell>{formatDate(p.lastVisit)}</TableCell>
                        <TableCell align="right">
                            <Tooltip title="Xem hồ sơ">
                                <IconButton onClick={() => onOpen(p)} size="small">
                                    <OpenInNewIcon fontSize="inherit" />
                                </IconButton>
                            </Tooltip>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
