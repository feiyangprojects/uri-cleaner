import { getRequiredEnv } from "./utils.ts";

export const BOT_TOKEN = getRequiredEnv("BOT_TOKEN");
export const BOT_SECRET = Deno.env.get("BOT_SECRET");

export const DEBUG = Deno.env.get("DEBUG") ? true : false;
export const LOCAL = JSON.parse(Deno.env.get("LOCAL") || "0");

export const MESSAGES = {
  DEMO_TITLE: "Send Query",
  DEMO_DESCRIPTION: "e.g. https://example.org/?utm_source=google",
  FAILED_TITLE: "Error",
  FAILED_DESCRIPTION:
    "Unable to process this query, please check input or try again later.",
  DONE_TITLE: "Done",
  DONE_DESCRIPTION: "Tap here to send the processed query.",
  START:
    "Hi, I can clean links from unnecessary search parameters and redirects, send me a link via this chat or inline query to start.",
};
