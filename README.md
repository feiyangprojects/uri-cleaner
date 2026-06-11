# URI Cleaner

> Simple URI cleaner bot for Telegram

## Run

1. Create clean rules
  - A EasyList filter list containing `removeparam` filters in `src/rules/main.txt`
  - A plain domain list in `src/rules/shorteners.txt`
2. Set environment variables
  - Get bot token from [@BotFather](https://t.me/BotFather), set it as `BOT_TOKEN`
  - Optionally, generate a secret using `deno eval 'import { getRandomString } from "./src/utils.ts"; console.log(getRandomString(16))'`, set it as `BOT_SECRET`
3. Setup your reverse proxy, then register the webhook endpoint on Telegram following [this guide](https://core.telegram.org/bots/api#setwebhook)
4. run the bot with `deno serve src/index.ts`
 
## License

GNU General Public License Version 3
