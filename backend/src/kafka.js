import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Kafka } from "kafkajs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const useAuth = Boolean(process.env.KAFKA_USERNAME && process.env.KAFKA_PASSWORD);
const useSSL = process.env.KAFKA_SSL === "true" || useAuth;

const caPath = path.join(__dirname, "..", "ca.pem");
const rawCa =
  process.env.KAFKA_CA_CERT ||
  (fs.existsSync(caPath) ? fs.readFileSync(caPath, "utf-8") : undefined);
const caCert = rawCa ? rawCa.replace(/\\n/g, "\n") : undefined;

export const kafka = new Kafka({
  clientId: "realtime-log-app",
  brokers: [process.env.KAFKA_BROKER || "localhost:9092"],
  connectionTimeout: 10000,
  authenticationTimeout: 10000,
  ssl: useSSL
    ? caCert
      ? { ca: [caCert] }
      : { rejectUnauthorized: false }
    : false,
  ...(useAuth && {
    sasl: {
      mechanism: process.env.KAFKA_SASL_MECHANISM || "scram-sha-256",
      username: process.env.KAFKA_USERNAME,
      password: process.env.KAFKA_PASSWORD,
    },
  }),
});