import "dotenv/config";
import { createBot } from "./bot.js";

const token = process.env.BOT_TOKEN;

if (!token) {
  throw new Error("BOT_TOKEN is required. Add it to .env");
}

const bot = createBot(token);

bot.launch(() => {
  console.log("Lead bot is running");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
