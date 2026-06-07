import { PrismaClient } from "../../generated/prisma/index.js";
import { badRequest, notFound, ok, serverError } from "../utils/response.js";

const prisma = new PrismaClient();

const toInt = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const normalizeText = (value) => {
  const text = String(value ?? "").trim();
  return text || null;
};

const bedInclude = {
  room: {
    select: {
      id: true,
      name: true,
      roomType: true,
      ward: {
        select: {
          id: true,
          name: true,
          department: { select: { id: true, name: true } },
        },
      },
    },
  },
};

const admissionInclude = {
  patient: {
    select: {
      id: true,
      dob: true,
      gender: true,
      user: { select: { id: true, fullName: true, phone: true, email: true } },
    },
  },
  doctor: {
    select: {
      id: true,
      degree: true,
      user: { select: { fullName: true } },
      specialty: { select: { name: true } },
    },
  },
  department: { select: { id: true, name: true } },
  bed: {
    select: {
      id: true,
      code: true,
      status: true,
      room: {
        select: {
          id: true,
          name: true,
          ward: {
            select: {
              id: true,
              name: true,
              department: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  },
};

export async function listDepartments(req, res) {
  try {
    const keyword = normalizeText(req.query.keyword);
    const items = await prisma.department.findMany({
      where: {
        isActive: true,
        ...(keyword ? { name: { contains: keyword } } : {}),
      },
      include: {
        wards: {
          where: { isActive: true },
          include: {
            rooms: {
              where: { isActive: true },
              include: { beds: true },
              orderBy: { name: "asc" },
            },
          },
          orderBy: { name: "asc" },
        },
        _count: {
          select: {
            doctors: true,
            services: true,
            admissions: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return ok(res, { items });
  } catch (err) {
    return serverError(res, err);
  }
}

export async function createDepartment(req, res) {
  try {
    const name = normalizeText(req.body?.name);
    if (!name) return badRequest(res, "name is required");

    const department = await prisma.department.create({
      data: {
        name,
        description: normalizeText(req.body?.description),
      },
    });

    return ok(res, { department }, "Created");
  } catch (err) {
    return serverError(res, err);
  }
}

export async function updateDepartment(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return badRequest(res, "Invalid department id");

    const exists = await prisma.department.findUnique({ where: { id } });
    if (!exists) return notFound(res, "Department not found");

    const department = await prisma.department.update({
      where: { id },
      data: {
        name: req.body?.name !== undefined ? normalizeText(req.body.name) : undefined,
        description: req.body?.description !== undefined ? normalizeText(req.body.description) : undefined,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : undefined,
      },
    });

    return ok(res, { department }, "Updated");
  } catch (err) {
    return serverError(res, err);
  }
}

export async function createWard(req, res) {
  try {
    const departmentId = toInt(req.body?.departmentId);
    const name = normalizeText(req.body?.name);
    if (!departmentId || !name) return badRequest(res, "departmentId and name are required");

    const ward = await prisma.ward.create({
      data: {
        departmentId,
        name,
        floor: normalizeText(req.body?.floor),
      },
    });

    return ok(res, { ward }, "Created");
  } catch (err) {
    return serverError(res, err);
  }
}

export async function createRoom(req, res) {
  try {
    const wardId = toInt(req.body?.wardId);
    const name = normalizeText(req.body?.name);
    if (!wardId || !name) return badRequest(res, "wardId and name are required");

    const room = await prisma.room.create({
      data: {
        wardId,
        name,
        roomType: normalizeText(req.body?.roomType),
      },
    });

    return ok(res, { room }, "Created");
  } catch (err) {
    return serverError(res, err);
  }
}

export async function listBeds(req, res) {
  try {
    const status = normalizeText(req.query.status);
    const roomId = toInt(req.query.roomId);
    const departmentId = toInt(req.query.departmentId);

    const beds = await prisma.bed.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(roomId ? { roomId } : {}),
        ...(departmentId
          ? {
              room: {
                ward: {
                  departmentId,
                },
              },
            }
          : {}),
      },
      include: bedInclude,
      orderBy: [{ roomId: "asc" }, { code: "asc" }],
    });

    return ok(res, { items: beds });
  } catch (err) {
    return serverError(res, err);
  }
}

export async function createBed(req, res) {
  try {
    const roomId = toInt(req.body?.roomId);
    const code = normalizeText(req.body?.code);
    if (!roomId || !code) return badRequest(res, "roomId and code are required");

    const bed = await prisma.bed.create({
      data: {
        roomId,
        code,
        status: req.body?.status || "AVAILABLE",
        note: normalizeText(req.body?.note),
      },
      include: bedInclude,
    });

    return ok(res, { bed }, "Created");
  } catch (err) {
    return serverError(res, err);
  }
}

export async function updateBed(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return badRequest(res, "Invalid bed id");

    const exists = await prisma.bed.findUnique({ where: { id } });
    if (!exists) return notFound(res, "Bed not found");

    const bed = await prisma.bed.update({
      where: { id },
      data: {
        code: req.body?.code !== undefined ? normalizeText(req.body.code) : undefined,
        status: req.body?.status !== undefined ? req.body.status : undefined,
        note: req.body?.note !== undefined ? normalizeText(req.body.note) : undefined,
      },
      include: bedInclude,
    });

    return ok(res, { bed }, "Updated");
  } catch (err) {
    return serverError(res, err);
  }
}

export async function listAdmissions(req, res) {
  try {
    const status = normalizeText(req.query.status);
    const patientProfileId = toInt(req.query.patientProfileId);
    const departmentId = toInt(req.query.departmentId);

    const admissions = await prisma.admission.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(patientProfileId ? { patientProfileId } : {}),
        ...(departmentId ? { departmentId } : {}),
      },
      include: admissionInclude,
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return ok(res, { items: admissions });
  } catch (err) {
    return serverError(res, err);
  }
}

export async function createAdmission(req, res) {
  try {
    const patientProfileId = toInt(req.body?.patientProfileId);
    if (!patientProfileId) return badRequest(res, "patientProfileId is required");

    const bedId = toInt(req.body?.bedId);
    const doctorId = toInt(req.body?.doctorId) || toInt(req.user?.doctorId);
    const departmentId = toInt(req.body?.departmentId);
    const medicalRecordId = toInt(req.body?.medicalRecordId);

    const admission = await prisma.$transaction(async (tx) => {
      if (bedId) {
        const bed = await tx.bed.findUnique({ where: { id: bedId } });
        if (!bed) throw new Error("Bed not found");
        if (!["AVAILABLE", "RESERVED"].includes(bed.status)) {
          throw new Error("Bed is not available");
        }
      }

      const created = await tx.admission.create({
        data: {
          patientProfileId,
          doctorId,
          departmentId,
          bedId,
          medicalRecordId,
          reason: normalizeText(req.body?.reason),
          status: bedId ? "ADMITTED" : "REQUESTED",
          admittedAt: bedId ? new Date() : null,
        },
        include: admissionInclude,
      });

      if (bedId) {
        await tx.bed.update({
          where: { id: bedId },
          data: { status: "OCCUPIED" },
        });
      }

      return created;
    });

    return ok(res, { admission }, "Created");
  } catch (err) {
    if (String(err?.message || "").includes("not available")) {
      return badRequest(res, err.message);
    }
    if (String(err?.message || "").includes("not found")) {
      return notFound(res, err.message);
    }
    return serverError(res, err);
  }
}

export async function assignAdmissionBed(req, res) {
  try {
    const id = toInt(req.params.id);
    const bedId = toInt(req.body?.bedId);
    if (!id || !bedId) return badRequest(res, "admission id and bedId are required");

    const admission = await prisma.$transaction(async (tx) => {
      const current = await tx.admission.findUnique({ where: { id } });
      if (!current) throw new Error("Admission not found");
      if (current.status === "DISCHARGED" || current.status === "CANCELLED") {
        throw new Error("Admission is already closed");
      }

      const bed = await tx.bed.findUnique({ where: { id: bedId } });
      if (!bed) throw new Error("Bed not found");
      if (!["AVAILABLE", "RESERVED"].includes(bed.status)) {
        throw new Error("Bed is not available");
      }

      if (current.bedId && current.bedId !== bedId) {
        await tx.bed.update({ where: { id: current.bedId }, data: { status: "AVAILABLE" } });
      }

      await tx.bed.update({ where: { id: bedId }, data: { status: "OCCUPIED" } });

      return tx.admission.update({
        where: { id },
        data: {
          bedId,
          status: "ADMITTED",
          admittedAt: current.admittedAt || new Date(),
        },
        include: admissionInclude,
      });
    });

    return ok(res, { admission }, "Updated");
  } catch (err) {
    const message = String(err?.message || "");
    if (message.includes("not available") || message.includes("already closed")) return badRequest(res, message);
    if (message.includes("not found")) return notFound(res, message);
    return serverError(res, err);
  }
}

export async function dischargeAdmission(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return badRequest(res, "Invalid admission id");

    const admission = await prisma.$transaction(async (tx) => {
      const current = await tx.admission.findUnique({ where: { id } });
      if (!current) throw new Error("Admission not found");
      if (current.status === "DISCHARGED") throw new Error("Admission is already discharged");

      if (current.bedId) {
        await tx.bed.update({ where: { id: current.bedId }, data: { status: "CLEANING" } });
      }

      return tx.admission.update({
        where: { id },
        data: {
          status: "DISCHARGED",
          dischargedAt: new Date(),
          dischargeSummary: normalizeText(req.body?.dischargeSummary),
        },
        include: admissionInclude,
      });
    });

    return ok(res, { admission }, "Discharged");
  } catch (err) {
    const message = String(err?.message || "");
    if (message.includes("already")) return badRequest(res, message);
    if (message.includes("not found")) return notFound(res, message);
    return serverError(res, err);
  }
}
