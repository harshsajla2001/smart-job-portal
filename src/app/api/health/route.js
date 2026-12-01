import { prisma } from "@/lib/db.js";
import { ok } from "@/lib/api-response.js";

export async function GET() {
  let dbStatus = "disconnected";
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "connected";
  } catch {
    dbStatus = "unreachable";
  }

  return ok({
    status: "ok",
    service: "smart-job-portal",
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
}
