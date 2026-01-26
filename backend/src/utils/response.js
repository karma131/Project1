export const ok = (res, data = {}, message = "OK") => {
    return res.json({ message, ...data });
};

export const created = (res, data = {}, message = "Created") => {
    return res.status(201).json({ message, ...data });
};

export const badRequest = (res, message = "Bad request") => {
    return res.status(400).json({ message });
};

export const unauthorized = (res, message = "Unauthorized") => {
    return res.status(401).json({ message });
};

export const forbidden = (res, message = "Forbidden") => {
    return res.status(403).json({ message });
};

export const notFound = (res, message = "Not found") => {
    return res.status(404).json({ message });
};

export const serverError = (res, err) => {
    return res.status(500).json({
        message: "Internal server error",
        error: String(err?.message || err),
    });
};
