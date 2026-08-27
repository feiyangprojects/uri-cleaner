import { StaticNetFilteringEngine } from "@gorhill/ubo-core";

export class Cleaner {
  #regexp =
    /((?:https?:)?\/\/)?((?:[a-z0-9-._~%]+(?::[a-z0-9-._~%]*)?@))?((?:[a-z0-9-]{1,63})(?:\.[a-z0-9-]{1,63})+)(\/[a-z0-9-._~%!#$&'()*+,/:;=?@\[\]]+)?/i;
  #snfe: StaticNetFilteringEngine;
  #shorteners: Set<string>;
  #targetInBodyShorteners: Map<string, RegExp>;

  protected constructor(
    snfe: StaticNetFilteringEngine,
    main: string,
    shorteners: string,
    targetInBodyShorteners: string,
  ) {
    this.#snfe = snfe;
    this.#snfe.useLists([{
      name: "main",
      raw: main,
    }]);

    this.#shorteners = new Set();
    for (const s of shorteners.split("\n")) {
      this.#shorteners.add(s);
    }

    this.#targetInBodyShorteners = new Map();
    for (const tibs of targetInBodyShorteners.split("\n")) {
      const tibss = tibs.split(" ");
      this.#targetInBodyShorteners.set(tibss[0], new RegExp(tibss[1], "g"));
    }
  }

  static async create() {
    const [main, shorteners, targetInBodyShorteners] = await Promise.all([
      Deno.readTextFile(`${import.meta.dirname}/rules/main.txt`),
      Deno.readTextFile(`${import.meta.dirname}/rules/shorteners.txt`),
      Deno.readTextFile(
        `${import.meta.dirname}/rules/target-in-body-shorteners.txt`,
      ),
    ]);

    return new Cleaner(
      await StaticNetFilteringEngine.create(),
      main,
      shorteners,
      targetInBodyShorteners,
    );
  }

  get(data: string): [string, string] {
    const url = this.#regexp.exec(data);
    if (url !== null && url.length >= 5) {
      if (url[1] === undefined) {
        url[1] = "https://";
      }
      return [url[3], url.slice(1, 5).join("")];
    }

    throw new TypeError("Can't find URL in string");
  }

  async expand(hostname: string, url: string) {
    const regexp = this.#targetInBodyShorteners.get(hostname);
    if (regexp !== undefined) {
      const response = await fetch(url);
      const matched = (await response.text()).match(regexp);
      if (matched !== null) {
        return matched[0];
      }
    }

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
    const hostAndUrl = this.get(data);

    const expandedUrl = await this.expand(hostAndUrl[0], hostAndUrl[1]);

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
