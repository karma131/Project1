import { signJwt, verifyJwt } from "./jwt.js";

export const generateToken = (user) => {
    const payload = {
        id: user.id,
        email: user.email,
        cccd: user.cccd,
        role_id: user.role_id,
        role_name: user.role_name || (user.role ? user.role.role_name : "nguoi_dan"),
    }
    return signJwt(payload);
}

export const verifyToken = (token) => {
    return verifyJwt(token);
}