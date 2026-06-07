# Hospital Management System

Hệ thống quản lý bệnh viện bao gồm **Admin – Doctor – Patient**, hỗ trợ quản lý người dùng, lịch hẹn, bệnh án và thanh toán.

---

## Tính năng chính

### 👨‍💼 Admin
- Quản lý bác sĩ & bệnh nhân
- Tạo mới / xem chi tiết hồ sơ
- Quản lý lịch làm việc
- Quản lý dịch vụ & hóa đơn
- Theo dõi thanh toán

### 👨‍⚕️ Doctor
- Xem lịch hẹn
- Quản lý bệnh nhân
- Tạo & cập nhật bệnh án
- Xem hồ sơ cá nhân

### 🧑‍🤝‍🧑 Patient
- Đặt lịch khám
- Xem lịch hẹn & bệnh án
- Xem hóa đơn & thanh toán
- Quản lý hồ sơ cá nhân

---

## 🛠️ Công nghệ sử dụng

### Frontend
- React + Vite
- React Router
- Tailwind CSS
- Axios
- React Icons

### Backend
- Node.js
- Express
- Prisma ORM
- MySQL
- JWT Authentication

---
## 📁 Cấu trúc thư mục

```txt
project-root/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.js
│   │
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── middlewares/
│   │   ├── validators/
│   │   ├── utils/
│   │   └── constants/
│   │
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── README.md
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── doctor/
│   │   │   └── patient/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── routes/
│   │   └── App.jsx
│   │
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md

