import "dotenv/config";
import { Kafka } from "kafkajs";
import { initDB, insertLogBatch } from "../db/index.js";
import { createWebSocketHub } from "../ws/hub.js";
import { kafka } from "../kafka.js";

const BATCH_SIZE_LIMIT = 50;
const MAX_WAIT_MS = 500;
const TOPIC = "system-logs";
const port = Number(process.env.PORT || 8082)

async function start() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in .env");
  }

//   const pool = await initDB(process.env.DATABASE_URL);
const prisma = await initDB();
  const hub = createWebSocketHub();

//   const kafka = new Kafka({
//     clientId: "log-consumer",
//     brokers: ["localhost:9092"],
//   });

  const consumer = kafka.consumer({ groupId: "log-processor-group" });
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC, fromBeginning: false });

  let logBatch = [];
  let offsetBatch = [];
  let isFlushing = false;

  async function flushBatch() {
    if (isFlushing || logBatch.length === 0) return;
    isFlushing = true;

    const logsToWrite = logBatch;
    const offsetsToCommit = offsetBatch;
    logBatch = [];
    offsetBatch = [];

    try {
        const inserted = await insertLogBatch(prisma, logsToWrite);
    //   const inserted = await insertLogBatch(pool, logsToWrite);
      console.log(`Flushed ${inserted} logs to PostgreSQL`);

      for (const logItem of logsToWrite) {
        hub.broadcast(logItem);
      }

      await consumer.commitOffsets(
        offsetsToCommit.map((o) => ({
          topic: o.topic,
          partition: o.partition,
          offset: (Number(o.offset) + 1).toString(),
        }))
      );
    } catch (err) {
      console.error("Flush failed:", err.message);
      logBatch = [...logsToWrite, ...logBatch];
      offsetBatch = [...offsetsToCommit, ...offsetBatch];
    } finally {
      isFlushing = false;
    }
  }

  const flushTimer = setInterval(flushBatch, MAX_WAIT_MS);

  await consumer.run({
    autoCommit: false,
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        logBatch.push(event);
        offsetBatch.push({ topic, partition, offset: message.offset });

        if (logBatch.length >= BATCH_SIZE_LIMIT) {
          await flushBatch();
        }
      } catch (err) {
        console.error("Malformed Kafka message:", err.message);
      }
    },
  });

  process.on("SIGINT", async () => {
    clearInterval(flushTimer);
    await flushBatch();
    await consumer.disconnect();
    // await pool.end();
    await prisma.$disconnect();
    process.exit(0);
  });
}

start();