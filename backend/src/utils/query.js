// src/utils/query.js

/**
 * Parse paging query
 * @param {object} query req.query
 * @returns { page, limit, skip }
 */
export const parsePaging = (query = {}) => {
    let page = Number(query.page);
    let limit = Number(query.limit);

    if (!Number.isInteger(page) || page <= 0) page = 1;
    if (!Number.isInteger(limit) || limit <= 0 || limit > 1000) limit = 10;

    const skip = (page - 1) * limit;

    return { page, limit, skip };
};

/**
 * Parse sort query for Prisma
 * @param {object} query req.query
 * @param {string[]} allowedFields
 * @param {string} defaultField
 * @returns {object} Prisma orderBy
 */
export const parseSort = (
    query = {},
    allowedFields = [],
    defaultField = "createdAt"
) => {
    let sortBy = query.sortBy || defaultField;
    let order = query.order || "desc";

    if (!allowedFields.includes(sortBy)) {
        sortBy = defaultField;
    }

    order = String(order).toLowerCase() === "asc" ? "asc" : "desc";

    return { [sortBy]: order };
};
