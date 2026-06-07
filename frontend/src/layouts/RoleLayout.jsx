import { useEffect, useRef, useState } from "react";
import { FiActivity, FiBell, FiLogOut } from "react-icons/fi";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationApi";
import bg1 from "../assets/bg1.png";
import bg2 from "../assets/bg2.jpg";

const ease = "ease-[cubic-bezier(0.22,1,0.36,1)]";

function getInitials(name, fallback) {
  return (name || fallback)
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function HamburgerIcon() {
  return (
    <span className="flex h-5 w-6 flex-col justify-center gap-1">
      <span className="block h-0.5 w-6 rounded-full bg-current" />
      <span className="block h-0.5 w-6 rounded-full bg-current" />
      <span className="block h-0.5 w-6 rounded-full bg-current" />
    </span>
  );
}

export default function RoleLayout({
  children,
  menus,
  portalLabel,
  roleLabel,
  fallbackName,
  notificationCount,
  activeMatcher,
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(notificationCount || 0);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "{}"));
  const notificationRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const displayName = user.fullName || user.full_name || fallbackName;
  const initials = getInitials(displayName, fallbackName);
  const avatarUrl = user.avatarUrl || user.avatar;

  const loadNotifications = async () => {
    try {
      const payload = await getMyNotifications({ limit: 8 });
      setNotifications(Array.isArray(payload?.items) ? payload.items : []);
      setUnreadCount(Number(payload?.unreadCount || 0));
    } catch {
      setNotifications([]);
      setUnreadCount(notificationCount || 0);
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 60000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const syncUser = () => setUser(JSON.parse(localStorage.getItem("user") || "{}"));
    window.addEventListener("storage", syncUser);
    window.addEventListener("user:updated", syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("user:updated", syncUser);
    };
  }, []);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!notificationRef.current?.contains(event.target)) {
        setNotificationOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleMarkRead = async (item) => {
    if (!item?.id) return;
    try {
      await markNotificationRead(item.id);
      await loadNotifications();
    } catch {
      setNotifications((list) =>
        list.map((n) => (n.id === item.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await loadNotifications();
    } catch {
      setNotifications((list) => list.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() })));
      setUnreadCount(0);
    }
  };

  const isItemActive = (item, isActive) => {
    if (activeMatcher) return activeMatcher(item, location, isActive);
    return item.path.includes("?")
      ? `${location.pathname}${location.search}` === item.path
      : isActive;
  };

  const textMotion = sidebarCollapsed
    ? "w-0 -translate-x-2 overflow-hidden opacity-0"
    : "w-[200px] translate-x-0 opacity-100";
  const itemLabelMotion = sidebarCollapsed
    ? "w-0 -translate-x-1 overflow-hidden opacity-0"
    : "w-auto translate-x-0 opacity-100";

  return (
    <div className="min-h-screen bg-[#eef6fb] text-slate-800">
      <div className="relative flex min-h-screen overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(circle at top left, rgba(94, 234, 212, 0.24), transparent 28%), radial-gradient(circle at top right, rgba(59, 130, 246, 0.18), transparent 24%), linear-gradient(180deg, #f7fbff 0%, #edf5fb 100%)",
          }}
        />

        <aside
          className={`relative hidden shrink-0 border-r border-white/70 bg-white/90 shadow-[0_18px_50px_rgba(13,38,76,0.08)] backdrop-blur-xl transition-[width] duration-500 ${ease} lg:flex lg:flex-col ${
            sidebarCollapsed ? "w-[96px]" : "w-[320px]"
          }`}
        >
          <div
            className={`pb-7 pt-6 transition-[padding] duration-500 ${ease} ${
              sidebarCollapsed ? "px-4" : "px-6"
            }`}
          >
            <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "gap-4"}`}>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((value) => !value)}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-800 transition-colors duration-200 hover:bg-cyan-50 hover:text-cyan-700"
                title={sidebarCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
              >
                <HamburgerIcon />
              </button>

              <div
                className={`flex min-w-0 items-center gap-3 transition-all duration-500 ${ease} ${textMotion}`}
                aria-hidden={sidebarCollapsed}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white shadow-lg shadow-cyan-200/70">
                  <FiActivity size={19} />
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-extrabold leading-none text-[#193a63]">Anna Hospital</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    {portalLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <nav
            className={`flex-1 pb-6 transition-[padding] duration-500 ${ease} ${
              sidebarCollapsed ? "px-3" : "px-4"
            }`}
          >
            <div className="space-y-2">
              {menus.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center rounded-2xl py-4 text-[15px] font-semibold transition-[background,box-shadow,color,padding,gap] duration-500 ${ease} ${
                        sidebarCollapsed ? "justify-center px-0" : "gap-3 px-4"
                      } ${
                        isItemActive(item, isActive)
                          ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-white shadow-[0_16px_28px_rgba(45,212,191,0.34)]"
                          : "text-slate-600 hover:bg-[#f2f8fd] hover:text-[#155b75]"
                      }`
                    }
                  >
                    <Icon size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-105" />
                    <span className={`whitespace-nowrap transition-all duration-300 ease-out ${itemLabelMotion}`}>
                      {item.label}
                    </span>
                  </NavLink>
                );
              })}
            </div>

            <div
              className={`mt-7 border-t border-slate-200 pt-6 transition-[padding] duration-500 ${ease} ${
                sidebarCollapsed ? "px-0" : "px-3"
              }`}
            >
              <button
                onClick={handleLogout}
                className={`flex w-full items-center rounded-2xl py-3 text-left text-[15px] font-semibold text-rose-500 transition-[background,padding,gap,color] duration-500 ${ease} hover:bg-rose-50 ${
                  sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3"
                }`}
                title={sidebarCollapsed ? "Đăng xuất" : undefined}
              >
                <FiLogOut size={18} />
                <span className={`whitespace-nowrap transition-all duration-300 ease-out ${itemLabelMotion}`}>
                  Đăng xuất
                </span>
              </button>
            </div>
          </nav>

          <div
            className={`relative mt-auto pb-6 transition-[padding] duration-500 ${ease} ${
              sidebarCollapsed ? "px-3" : "px-4"
            }`}
          >
            <div
              className={`absolute inset-x-4 bottom-20 top-0 rounded-[30px] bg-cover bg-bottom transition-opacity duration-300 ${
                sidebarCollapsed ? "opacity-0" : "opacity-40"
              }`}
              style={{ backgroundImage: `url(${bg1})` }}
            />
            <div
              className={`relative overflow-hidden border border-white/80 bg-white/88 shadow-[0_18px_40px_rgba(34,75,124,0.14)] backdrop-blur transition-[border-radius,padding] duration-500 ${ease} ${
                sidebarCollapsed ? "rounded-3xl p-3" : "rounded-[26px] p-4"
              }`}
            >
              <div
                className={`flex items-center transition-[gap] duration-500 ${ease} ${
                  sidebarCollapsed ? "justify-center gap-0" : "gap-3"
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-sky-100 to-cyan-100 text-xs font-bold text-cyan-700">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div
                  className={`min-w-0 transition-all duration-300 ease-out ${
                    sidebarCollapsed
                      ? "w-0 -translate-x-1 overflow-hidden opacity-0"
                      : "w-[168px] translate-x-0 opacity-100"
                  }`}
                  aria-hidden={sidebarCollapsed}
                >
                  <p className="truncate text-sm font-bold text-slate-800">{displayName}</p>
                  <p className="text-xs text-slate-500">{roleLabel}</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <header className="relative z-50 flex h-24 items-center justify-between px-4 sm:px-6 lg:px-10">
            <div
              className="absolute inset-x-4 inset-y-4 hidden rounded-[30px] border border-white/70 bg-white/60 shadow-[0_12px_40px_rgba(28,63,110,0.08)] backdrop-blur md:block"
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0.94), rgba(255,255,255,0.78)), url(${bg2})`,
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
                backgroundPosition: "center right",
              }}
            />

            <div className="relative z-10 lg:hidden">
              <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 shadow-[0_10px_30px_rgba(28,63,110,0.08)] backdrop-blur">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white">
                  <FiActivity size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#193a63]">Anna Hospital</p>
                  <p className="text-xs text-slate-500">{portalLabel}</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 ml-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarCollapsed((value) => !value)}
                className="hidden"
                title={sidebarCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
              >
                <span className="scale-75">
                  <HamburgerIcon />
                </span>
              </button>

              <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => setNotificationOpen((value) => !value)}
                className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-600 shadow-[0_10px_26px_rgba(29,78,216,0.10)] transition-[color,transform] duration-200 hover:-translate-y-0.5 hover:text-cyan-600"
              >
                <FiBell size={18} />
                {!!unreadCount && (
                  <span className="absolute right-2 top-2 h-4 min-w-[1rem] rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              {notificationOpen ? (
                <div className="fixed right-6 top-24 z-[9999] w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.18)]">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">Thông báo</p>
                      <p className="text-xs font-semibold text-slate-400">{unreadCount} chưa đọc</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-700 hover:bg-cyan-100"
                    >
                      Đọc tất cả
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto p-2">
                    {notifications.length ? (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleMarkRead(item)}
                          className={[
                            "block w-full rounded-2xl px-3 py-3 text-left transition hover:bg-slate-50",
                            item.isRead ? "bg-white" : "bg-cyan-50/70",
                          ].join(" ")}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={[
                                "mt-1 h-2.5 w-2.5 shrink-0 rounded-full",
                                item.isRead ? "bg-slate-300" : "bg-cyan-500",
                              ].join(" ")}
                            />
                            <span className="min-w-0">
                              <span className="block text-sm font-extrabold text-slate-800">{item.title}</span>
                              {item.message ? (
                                <span className="mt-1 line-clamp-2 block text-xs font-medium leading-5 text-slate-500">
                                  {item.message}
                                </span>
                              ) : null}
                              <span className="mt-2 block text-[11px] font-semibold text-slate-400">
                                {item.createdAt ? new Date(item.createdAt).toLocaleString("vi-VN") : ""}
                              </span>
                            </span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-10 text-center text-sm font-semibold text-slate-400">
                        Chưa có thông báo
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
              </div>

              <div className="hidden items-center gap-3 rounded-full bg-white/88 px-4 py-2 shadow-[0_10px_26px_rgba(29,78,216,0.10)] backdrop-blur sm:flex">
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800">{displayName}</p>
                  <p className="text-xs text-slate-500">{roleLabel}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-sky-100 to-cyan-100 text-xs font-bold text-cyan-700">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
              </div>
            </div>
          </header>

          <main className="relative z-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6 lg:px-10 lg:pb-10">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
