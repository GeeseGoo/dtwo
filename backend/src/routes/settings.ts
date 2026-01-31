import { Router } from "express";
import { prisma } from "../db";
import { formatSettings, serializePayload } from "../serialization";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const parseNumber = (value: string | undefined, fallback: number) => {
  const parsed = Number.parseInt(value ?? "", 10);
  if (Number.isNaN(parsed)) {
    return fallback;
  }
  return parsed;
};

export const settingsRouter = Router();

settingsRouter.post("/", async (req, res, next) => {
  try {
    const serialized = serializePayload(req.body);
    if (!serialized.ok) {
      return res.status(400).json({ message: serialized.error });
    }

    const created = await prisma.settings.create({
      data: {
        data: serialized.value,
      },
    });

    return res.status(201).json(formatSettings(created));
  } catch (error) {
    return next(error);
  }
});

settingsRouter.get("/", async (req, res, next) => {
  try {
    const limitRaw = parseNumber(
      req.query.limit as string | undefined,
      DEFAULT_LIMIT,
    );
    const offsetRaw = parseNumber(req.query.offset as string | undefined, 0);
    const limit = Math.min(Math.max(limitRaw, 1), MAX_LIMIT);
    const offset = Math.max(offsetRaw, 0);

    const [items, total] = await Promise.all([
      prisma.settings.findMany({
        skip: offset,
        take: limit,
        orderBy: { updatedAt: "desc" },
      }),
      prisma.settings.count(),
    ]);

    return res.json({
      items: items.map(formatSettings),
      total,
      limit,
      offset,
    });
  } catch (error) {
    return next(error);
  }
});

settingsRouter.get("/:uid", async (req, res, next) => {
  try {
    const { uid } = req.params;
    const item = await prisma.settings.findUnique({ where: { id: uid } });

    if (!item) {
      return res.status(404).json({ message: "Settings not found" });
    }

    return res.json(formatSettings(item));
  } catch (error) {
    return next(error);
  }
});

settingsRouter.put("/:uid", async (req, res, next) => {
  try {
    const { uid } = req.params;
    const existing = await prisma.settings.findUnique({ where: { id: uid } });

    if (!existing) {
      return res.status(404).json({ message: "Settings not found" });
    }

    const serialized = serializePayload(req.body);
    if (!serialized.ok) {
      return res.status(400).json({ message: serialized.error });
    }

    const updated = await prisma.settings.update({
      where: { id: uid },
      data: {
        data: serialized.value,
      },
    });

    return res.json(formatSettings(updated));
  } catch (error) {
    return next(error);
  }
});

settingsRouter.delete("/:uid", async (req, res, next) => {
  try {
    const { uid } = req.params;
    await prisma.settings.deleteMany({ where: { id: uid } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
