import { PrismaClient } from "../../generated/prisma/index.js";
import { ok, badRequest, notFound, serverError } from "../utils/response.js";

const prisma = new PrismaClient();

/**
 * GET /api/services?keyword=
 * DOCTOR / ADMIN
 */
export const listServices = async (req, res) => {
  try {
    const keyword = String(req.query.keyword || "").trim();

    const where = {
      isActive: true,
      ...(keyword ? { name: { contains: keyword } } : {}),
    };

    const items = await prisma.service.findMany({
      where,
      select: {
        id: true,
        name: true,
        price: true,
      },
      orderBy: { name: "asc" },
      take: 20,
    });

    return ok(res, { items });
  } catch (err) {
    return serverError(res, err);
  }
};

/**
 * GET /api/services/:id
 * DOCTOR / ADMIN
 */
export const getService = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return badRequest(res, "Invalid service id");

    const service = await prisma.service.findUnique({
      where: { id },
    });

    if (!service) return notFound(res, "Service not found");
    return ok(res, { service });
  } catch (err) {
    return serverError(res, err);
  }
};

/**
 * POST /api/services
 * ADMIN
 */
export const createService = async (req, res) => {
  try {
    const { name, price, specialtyId, description, isActive } = req.body || {};

    if (!name || price == null) {
      return badRequest(res, "name and price are required");
    }

    const service = await prisma.service.create({
      data: {
        name: String(name).trim(),
        price,
        specialtyId: specialtyId ?? null,
        description: description ?? null,
        isActive: isActive ?? true,
      },
    });

    return ok(res, { service }, "Created");
  } catch (err) {
    return serverError(res, err);
  }
};

/**
 * PATCH /api/services/:id
 * ADMIN
 */
export const updateService = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return badRequest(res, "Invalid service id");

    const exists = await prisma.service.findUnique({ where: { id } });
    if (!exists) return notFound(res, "Service not found");

    const { name, price, specialtyId, description, isActive } = req.body || {};

    const service = await prisma.service.update({
      where: { id },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
        price: price !== undefined ? price : undefined,
        specialtyId: specialtyId !== undefined ? specialtyId : undefined,
        description: description !== undefined ? description : undefined,
        isActive: isActive !== undefined ? isActive : undefined,
      },
    });

    return ok(res, { service }, "Updated");
  } catch (err) {
    return serverError(res, err);
  }
};

/**
 * DELETE /api/services/:id
 * ADMIN
 * set isActive = false
 */
export const deleteService = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return badRequest(res, "Invalid service id");

    const exists = await prisma.service.findUnique({ where: { id } });
    if (!exists) return notFound(res, "Service not found");

    await prisma.service.update({
      where: { id },
      data: { isActive: false },
    });

    return ok(res, "Deleted");
  } catch (err) {
    return serverError(res, err);
  }
};
