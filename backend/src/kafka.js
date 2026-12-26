import "dotenv/config";
import { Kafka } from "kafkajs";

const useAuth = Boolean(process.env.KAFKA_USERNAME && process.env.KAFKA_PASSWORD);

export const kafka = new Kafka({
  clientId: "realtime-log-app",
  brokers: [process.env.KAFKA_BROKER || "localhost:9092"],
  ssl: process.env.KAFKA_SSL === "true" || useAuth,
  ...(useAuth && {
    sasl: {
      mechanism: process.env.KAFKA_SASL_MECHANISM || "scram-sha-256",
      username: process.env.KAFKA_USERNAME,
      password: process.env.KAFKA_PASSWORD,
    },
  }),
});