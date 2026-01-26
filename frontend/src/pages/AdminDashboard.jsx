// src/pages/AdminDashboard.jsx
import { Outlet } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";

export default function AdminDashboard() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
