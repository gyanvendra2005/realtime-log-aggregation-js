import { PrismaClient } from "@prisma/client";

export async function initDB() {
  const prisma = new PrismaClient();
  await prisma.$connect();
  console.log("PostgreSQL connected via Prisma");
  return prisma;
}

export async function insertLogBatch(prisma, logs) {
  if (!logs.length) return 0;

  const result = await prisma.systemLog.createMany({
    data: logs.map((log) => ({
      id: log.id,
      timestamp: new Date(log.time),
      level: log.level,
      service: log.service,
      message: log.message,
    })),
    skipDuplicates: true,
  });

  return result.count;
}