import { Router } from 'express';
// import prisma from '../db.js';  Uncomment when database integration is needed

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'backend', time: new Date().toISOString() });
});

// Nghiệp vụ 1: hộ khẩu – nhân khẩu (mock)
router.get('/v1/hokhau', (req, res) => {
  res.json([
    { id: 1, maHoKhau: 'HK001', diaChi: 'Tổ 1 - Phường A', nhanKhauCount: 3 },
    { id: 2, maHoKhau: 'HK002', diaChi: 'Tổ 2 - Phường B', nhanKhauCount: 5 }
  ]);
});

// Nghiệp vụ 2: khoản thu (mock)
router.get('/v1/khoan-thu', (req, res) => {
  res.json([
    { id: 1, ten: 'Phí vệ sinh', soTien: 50000 },
    { id: 2, ten: 'Quỹ dân phố', soTien: 100000 }
  ]);
});

export default router;
