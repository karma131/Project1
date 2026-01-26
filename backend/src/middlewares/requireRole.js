// src/middlewares/requireRole.js
import { forbidden } from "../utils/response.js";

export const requireRole = (...allowedRoles) => {
    const allowed = allowedRoles
        .flat()
        .filter(Boolean)
        .map((r) => String(r).toLowerCase());

    return (req, res, next) => {
        const user = req.user;

        if (!user) {
            return forbidden(res, "Unauthorized");
        }

        const roleRaw = user.role ?? user.role_name ?? user.userRole ?? "";
        const role = String(roleRaw).toLowerCase();

        if (allowed.length === 0) {
            return next();
        }

        if (!allowed.includes(role)) {
            return forbidden(res);
        }

        return next();
    };
};
