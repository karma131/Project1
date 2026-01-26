import {
    FiHome,
    FiCalendar,
    FiUsers,
    FiFileText,
    FiStar,
    FiUser,
    FiLogOut,
    FiActivity,
} from "react-icons/fi";
import { NavLink, useNavigate, Outlet } from "react-router-dom";

export default function DoctorLayout() {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const displayName = user.fullName || user.full_name || "Bác sĩ";

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    const MENUS = [
        { icon: FiHome, label: "Tổng quan", path: "/doctor/dashboard" },
        { icon: FiCalendar, label: "Lịch hẹn", path: "/doctor/appointments" },
        { icon: FiUsers, label: "Bệnh nhân", path: "/doctor/patients" },
        { icon: FiFileText, label: "Bệnh án", path: "/doctor/medical-records" },
        { icon: FiStar, label: "Feedback", path: "/doctor/feedback" },
        { icon: FiUser, label: "Hồ sơ", path: "/doctor/profile" },
    ];

    return (
        <div className="flex h-screen overflow-hidden bg-slate-50">
            <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-slate-200 bg-white md:flex">
                <div className="h-16 flex items-center gap-2 px-4 border-b border-slate-200">
                    <div className="h-9 w-9 rounded-full bg-emerald-500 flex items-center justify-center text-white font-semibold">
                        D
                    </div>
                    <div className="leading-tight">
                        <p className="font-semibold text-sm">Anna Clinic</p>
                        <p className="text-xs text-slate-500">Doctor Portal</p>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                    {MENUS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium ${
                                        isActive
                                            ? "bg-emerald-50 text-emerald-600"
                                            : "text-slate-600 hover:bg-slate-50"
                                    }`
                                }
                            >
                                <Icon size={18} />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}

                    <button
                        onClick={handleLogout}
                        className="mt-6 flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 w-full"
                    >
                        <FiLogOut size={18} />
                        <span>Đăng xuất</span>
                    </button>
                </nav>

                <div className="px-4 py-3 border-t border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                    <FiActivity size={14} />
                    <span>Đang đăng nhập: {displayName}</span>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col md:pl-64">
                <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6">
                    <p className="font-semibold text-slate-800">
                        {/* Bảng điều khiển bác sĩ */}
                    </p>

                    <div className="flex items-center gap-3 text-sm">
                        <span className="hidden sm:inline text-slate-600">
                            {displayName}
                        </span>
                        <button
                            onClick={handleLogout}
                            className="rounded-full border border-slate-200 px-3 py-1 text-xs hover:bg-slate-50 flex items-center gap-1"
                        >
                            <FiLogOut size={14} />
                            <span>Thoát</span>
                        </button>
                    </div>
                </header>

                <main className="min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
