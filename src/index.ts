import { Bot, InlineQueryResultBuilder, webhookCallback } from "grammy";
import { InlineQueryResultArticle } from "grammy_types";
import {
  BOT_SECRET,
  BOT_TOKEN,
  DEBUG,
  LOCAL,
  MESSAGES,
} from "./consts.ts";
import { Cleaner, getRandomString, handleError } from "./utils.ts";

const bot = new Bot(BOT_TOKEN);
const cleaner = await Cleaner.create();
bot.command("start", (ctx) => ctx.reply(MESSAGES.START));
bot.on("message:text", async (ctx) => {
  let reply;
  try {
    reply = await cleaner.clean(ctx.message.text);
  } catch (error) {
    if (DEBUG && error instanceof Error) {
      console.error(`${error.name}: ${error.message}`);
    }

    reply = MESSAGES.FAILED_DESCRIPTION;
  }

  await ctx.reply(reply);
});
bot.on("inline_query", async (ctx) => {
  let result: InlineQueryResultArticle;
  if (ctx.inlineQuery.query.length > 0) {
    try {
      result = InlineQueryResultBuilder.article(
        getRandomString(8),
        MESSAGES.DONE_TITLE,
        { description: MESSAGES.DONE_DESCRIPTION },
      ).text(await cleaner.clean(ctx.inlineQuery.query));
    } catch (error) {
      if (DEBUG && error instanceof Error) {
        console.error(`${error.name}: ${error.message}`);
      }

      result = InlineQueryResultBuilder.article(
        getRandomString(8),
        MESSAGES.FAILED_TITLE,
        { description: MESSAGES.FAILED_DESCRIPTION },
      ).text(ctx.inlineQuery.query);
    }
  } else {
    result = InlineQueryResultBuilder.article(
      getRandomString(8),
      MESSAGES.DEMO_TITLE,
      { description: MESSAGES.DEMO_DESCRIPTION },
    ).text(await cleaner.clean(MESSAGES.DEMO_DESCRIPTION.split(" ")[1]));
  }

  await ctx.answerInlineQuery([result]);
});
bot.catch(handleError);

if (LOCAL) {
  await bot.start();
}

const fetch = webhookCallback(bot, "std/http", { secretToken: BOT_SECRET });
export default {
  fetch: (req: Request) => {
    try {
      return fetch(req)
    } catch (error) {
      if (error instanceof Error) {
        handleError(error);
      }
    }
  },
};
