import { StaticNetFilteringEngine } from "@gorhill/ubo-core";

export class Cleaner {
  // https://stackoverflow.com/a/9284473
  #regexp =
    /^((?:https?:)?\/\/)?(?:\S+(?::\S*)?@)?((?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u00a1-\uffff][a-z0-9\u00a1-\uffff_-]{0,62})?[a-z0-9\u00a1-\uffff]\.)+(?:[a-z\u00a1-\uffff]{2,}\.?))(?::\d{2,5})?(?:[/?#]\S*)?$/i;
  #snfe: StaticNetFilteringEngine;
  #shorteners: Set<string>;

  protected constructor(
    snfe: StaticNetFilteringEngine,
    main: string,
    shorteners: string,
  ) {
    this.#snfe = snfe;
    this.#snfe.useLists([{
      name: "main",
      raw: main,
    }]);

    this.#shorteners = new Set();
    for (const shortener of shorteners.split("\n")) {
      this.#shorteners.add(shortener);
    }
  }

  static async create() {
    const [main, shorteners] = await Promise.all([
      Deno.readTextFile(`${import.meta.dirname}/rules/main.txt`),
      Deno.readTextFile(`${import.meta.dirname}/rules/shorteners.txt`),
    ]);

    return new Cleaner(
      await StaticNetFilteringEngine.create(),
      main,
      shorteners,
    );
  }

  get(data: string): RegExpExecArray {
    const url = this.#regexp.exec(data);
    if (url !== null && url.length >= 2) {
      if (url[1] === undefined) {
        url[1] = "https://";
        url[0] = `${url[1]}${url[0]}`;
      }
      return url;
    }

    throw new TypeError("Can't find URL in string");
  }

  async expand(url: string, hostname: string) {
    if (this.#shorteners.has(hostname)) {
      const response = await fetch(url, { redirect: "manual" });

      const location = response.headers.get("location");
      if (location !== null) {
        return location;
      }
    }
    return url;
  }

  async clean(data: string) {
    const url = this.get(data);

    const expandedUrl = await this.expand(url[0], url[2]);

    const result = this.#snfe.filterQuery({
      url: expandedUrl,
    });

    if (result?.redirectURL !== undefined) {
      return result.redirectURL;
    } else {
      return expandedUrl;
    }
  }
}

export function getRandomString(length: number): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);

  return array.reduce(
    (accu, curr) => accu += curr.toString(16).padStart(2, "0"),
    "",
  );
}

export function getRequiredEnv(key: string): string {
  const env = Deno.env.get(key);
  if (env !== undefined) {
    return env;
  } else {
    throw new Error(`Env var \`${key}\` must be defined.`);
  }
}

export function handleError(error: Error) {
  switch (error.message) {
    case "GrammyError in middleware: Call to 'answerInlineQuery' failed! (400: Bad Request: query is too old and response timeout expired or query ID is invalid)":
      console.warn(
        "Warning: Some query can't be processed in time, is this bot running on a slow network?",
      );
      break;
    default:
      console.error(`${error.name}: ${error.message}`);
      break;
  }
}
