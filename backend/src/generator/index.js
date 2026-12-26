import { randomUUID } from "crypto";
import { Kafka } from "kafkajs";
import { kafka } from "../kafka.js";

const LEVELS = ["INFO", "DEBUG", "WARN", "ERROR"];
const SERVICES = [
  "pg-router",
  "watchtower",
  "tokens",
  "terminals",
  "order-service",
  "account-service",
  "splitz",
];
const MESSAGES = [
  "User authentication successful",
  "Database connection timeout retrying...",
  "Failed to process payment: insufficient funds",
  "Cache miss for product inventory metadata",
  "API gateway rate limit exceeded for client IP",
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// const kafka = new Kafka({
//   clientId: "log-generator",
//   brokers: ["localhost:9092"],
// });

const producer = kafka.producer();
let messageCount = 0;

async function start() {
  await producer.connect();
  console.log("Starting log generator at ~100 RPS...");

  const timer = setInterval(async () => {
    const event = {
      id: randomUUID(),
      time: new Date().toISOString(),
      level: pick(LEVELS),
      service: pick(SERVICES),
      message: pick(MESSAGES),
    };

    try {
      await producer.send({
        topic: "system-logs",
        messages: [{ value: JSON.stringify(event) }],
      });

      messageCount++;
      if (messageCount % 100 === 0) {
        console.log(
          `Shipped ${messageCount} logs to Kafka (Last: [${event.level}] ${event.service})`
        );
      }
    } catch (err) {
      console.error("Kafka write error:", err.message);
    }
  }, 10);

  process.on("SIGINT", async () => {
    clearInterval(timer);
    await producer.disconnect();
    process.exit(0);
  });
}

start();