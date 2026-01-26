// src/middlewares/auth.js

import { verifyToken } from "../utils/JWTactions.js";

/**
 * Middleware xác thực JWT
 * - Đọc token từ Authorization: Bearer <token>
 * - Giải mã => gắn vào req.user
 * - Token sai / hết hạn => 401
 */
export function auth(req, res, next) {
  const header =
    req.headers.authorization || req.headers.Authorization || "";

  // Format: "Bearer xxxxxx"
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match ? match[1] : null;

  if (!token) {
    return res
      .status(401)
      .json({ message: "Thiếu token xác thực (Unauthorized)" });
  }

  try {
    const decoded = verifyToken(token);

    // Chuẩn hoá trường user
    const userId = decoded?.sub ?? decoded?.user_id ?? decoded?.id;
    const roleName =
      decoded?.role_name ?? decoded?.role ?? decoded?.user_role;

    req.user = {
      ...decoded,
      id: userId,
      role_name: roleName,
    };

    next();
  } catch (err) {
    const isExpired =
      err?.name === "TokenExpiredError" ||
      err?.code === "JWT_EXPIRED";

    return res.status(401).json({
      message: isExpired ? "Token đã hết hạn" : "Token không hợp lệ",
    });
  }
}

/**
 * Middleware kiểm tra quyền (RBAC)
 * - roles = []: chỉ cần đăng nhập
 * - Nếu user.role_name nằm trong roles → OK
 * - Admin luôn được phép truy cập
 */
export function rbac(roles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userRole = req.user.role_name;

    // Không yêu cầu role => chỉ cần đăng nhập
    if (roles.length === 0) return next();

    // Admin bypass mọi quyền
    if (userRole === "ADMIN" || userRole === "admin") return next();

    // Role hợp lệ
    if (roles.includes(userRole)) return next();

    // Không có quyền
    return res
      .status(403)
      .json({ message: "Forbidden: Insufficient rights" });
  };
}
