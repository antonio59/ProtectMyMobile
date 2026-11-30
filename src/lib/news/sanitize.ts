/**
 * Cleaning layer for syndicated news text: strip script/style/JSON-LD inner
 * text, Jina Reader headers, and leftover page JavaScript; decide when a body
 * is too thin or corrupted to show; and recover a real outlet name when the
 * importer stored "News Feed".
 */

const GENERIC_SOURCE_NAMES = new Set([
  "news feed",
  "news",
  "google news",
  "rss",
  "feed",
]);

/** Hostnames that are aggregators, not the original publisher. */
const AGGREGATOR_HOSTS = new Set([
  "news.google.com",
  "news.google.co.uk",
  "google.com",
  "r.jina.ai",
]);

const OUTLET_BY_HOST: Record<string, string> = {
  "dailymail.co.uk": "Daily Mail",
  "dailymail.com": "Daily Mail",
  "mailonsunday.co.uk": "Daily Mail",
  "thesun.co.uk": "The Sun",
  "mirror.co.uk": "The Mirror",
  "express.co.uk": "Daily Express",
  "thetimes.com": "The Times",
  "thetimes.co.uk": "The Times",
  "telegraph.co.uk": "The Telegraph",
  "theguardian.com": "The Guardian",
  "bbc.co.uk": "BBC",
  "bbc.com": "BBC",
  "standard.co.uk": "Evening Standard",
  "metro.co.uk": "Metro",
  "independent.co.uk": "The Independent",
  "itv.com": "ITV News",
  "itv.co.uk": "ITV News",
  "sky.com": "Sky News",
  "news.sky.com": "Sky News",
  "lbc.co.uk": "LBC",
  "reuters.com": "Reuters",
  "cbsnews.com": "CBS News",
  "mylondon.news": "My London",
  "yorkshirelive.co.uk": "Yorkshire Live",
  "expressandstar.com": "Express and Star",
  "sussexexpress.co.uk": "Sussex Express",
  "theargus.co.uk": "The Argus",
  "smh.com.au": "Sydney Morning Herald",
};

const HTML_ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&mdash;": "—",
  "&ndash;": "–",
  "&hellip;": "...",
};

const JINA_HEADER = /^(?:title|url source|markdown content|warning|published time|warning code)\s*:/i;

const ARTIFACT_MARKERS = [
  '{"@context"',
  '"@type":"VideoObject"',
  "to view this video please enable javascript",
  "window.addeventlistener",
  "markdown content:",
  "url source:",
  "title: google news",
];

/** After removing the headline, a leftover this short is treated as a stub.
 * 12 unique words still rejects title-only and "read the original" fillers,
 * but keeps a genuine two-sentence summary. */
const MIN_UNIQUE_BODY_WORDS = 12;

export function stripHtml(html: string): string {
  if (!html) return "";
  let text = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\b[^>]*>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript\b[^>]*>/gi, " ")
    .replace(/<template\b[^>]*>[\s\S]*?<\/template\b[^>]*>/gi, " ");
  text = text.replace(/<[^>]+>/g, " ");
  for (const [entity, char] of Object.entries(HTML_ENTITIES)) {
    text = text.replace(new RegExp(entity, "g"), char);
  }
  text = text.replace(/&#(\d+);/g, (_match, dec) => String.fromCharCode(Number(dec)));
  text = text.replace(/&#x([0-9a-f]+);/gi, (_match, hex) => String.fromCharCode(parseInt(hex, 16)));
  return text.replace(/\s+/g, " ").trim();
}

/** Remove JSON-LD blobs, Jina Reader headers, and leftover page scripts. */
export function stripScrapeArtifacts(text: string): string {
  if (!text) return "";
  let out = text;
  // JSON-LD / schema.org objects and anything that follows them.
  out = out.replace(/\{["']?@context["']?[\s\S]*/, " ");
  out = out.replace(/\{["']?@type["']?\s*:\s*["']VideoObject["'][\s\S]*/, " ");
  // Video embed leftover copy.
  out = out.replace(/To view this video please enable JavaScript[\s\S]*/i, " ");
  out = out.replace(/window\.addEventListener\s*\([\s\S]*/, " ");
  // Jina / r.jina.ai headers, including when they have been flattened onto one line.
  out = out.replace(/\bTitle:\s*Google News\b/gi, " ");
  out = out.replace(/\bURL Source:\s*\S+/gi, " ");
  out = out.replace(/\bPublished Time:\s*\S+/gi, " ");
  out = out.replace(/\bWarning(?: Code)?:\s*[^\n]*/gi, " ");
  out = out.replace(/\bMarkdown Content:\s*/gi, " ");
  out = out
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim();
      if (!JINA_HEADER.test(trimmed)) return true;
      // Keep the line only if it also contains a real sentence after the header.
      return /[.?!]/.test(trimmed);
    })
    .join("\n");
  // A Google News RSS article URL left behind by the reader.
  out = out.replace(/https?:\/\/news\.google\.com\/rss\/articles\/\S+/gi, " ");
  return out.replace(/\s+/g, " ").trim();
}

export function sanitizeNewsText(
  input: string | undefined,
  opts: { title?: string } = {},
): string {
  if (!input) return "";
  let text = stripHtml(input);
  text = stripScrapeArtifacts(text);
  const title = opts.title?.trim();
  if (title) {
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(`^${escaped}\\s*`, "i"), "").trim();
  }
  return text.replace(/\s+/g, " ").trim();
}

function wordSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

export function isThinOrGarbageBody(
  body: string | undefined,
  title?: string,
): boolean {
  const raw = (body ?? "").trim();
  if (!raw) return true;
  // Decide on the cleaned text. Raw Jina headers or a script tag should not
  // hide a body that sanitises to a real summary.
  const cleaned = sanitizeNewsText(raw, { title });
  if (!cleaned) return true;
  const cleanedLower = cleaned.toLowerCase();
  if (ARTIFACT_MARKERS.some((m) => cleanedLower.includes(m))) return true;
  const titleWords = title ? wordSet(title) : new Set<string>();
  const leftover = [...wordSet(cleaned)].filter((w) => !titleWords.has(w));
  return leftover.length < MIN_UNIQUE_BODY_WORDS;
}

function hostOf(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function outletFromHost(host: string): string | null {
  if (OUTLET_BY_HOST[host]) return OUTLET_BY_HOST[host];
  const parts = host.split(".");
  for (let i = 1; i < parts.length - 1; i++) {
    const suffix = parts.slice(i).join(".");
    if (OUTLET_BY_HOST[suffix]) return OUTLET_BY_HOST[suffix];
  }
  return null;
}

/** "Story title - The Mirror" / "Story title | BBC News" → The Mirror / BBC News. */
export function outletFromTitle(title?: string): string | null {
  if (!title) return null;
  const match = title.match(/\s[-–—|]\s+([^|-–—]{2,60})$/);
  if (!match) return null;
  let name = match[1].trim();
  name = name.replace(/\s*\(.*\)\s*$/, "").trim();
  if (/^https?:/i.test(name)) return null;
  const hostish = name.replace(/^www\./, "").toLowerCase();
  if (OUTLET_BY_HOST[hostish]) return OUTLET_BY_HOST[hostish];
  if (GENERIC_SOURCE_NAMES.has(name.toLowerCase())) return null;
  // "dailymail.com" without a map hit: title-case the label minus TLD.
  if (/^[a-z0-9.-]+\.(com|co\.uk|org|net|uk)$/i.test(name)) {
    const mapped = outletFromHost(hostish);
    if (mapped) return mapped;
    return null;
  }
  return name;
}

export function displaySourceName(input: {
  sourceName?: string | null;
  sourceUrl?: string | null;
  title?: string;
}): string {
  const given = input.sourceName?.trim() ?? "";
  if (given && !GENERIC_SOURCE_NAMES.has(given.toLowerCase())) {
    return given;
  }
  const fromTitle = outletFromTitle(input.title);
  if (fromTitle) return fromTitle;

  const host = hostOf(input.sourceUrl ?? undefined);
  if (host && !AGGREGATOR_HOSTS.has(host)) {
    const fromHost = outletFromHost(host);
    if (fromHost) return fromHost;
  }
  return given && !GENERIC_SOURCE_NAMES.has(given.toLowerCase()) ? given : "";
}

/**
 * "More {label}s" turns the "News" label into "More Newss".
 * Irregular labels get a readable heading; regular plurals keep the suffix.
 */
export function relatedStoriesHeading(label: string): string {
  const trimmed = label.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "news") return "More stories";
  if (lower === "tip") return "More tips";
  if (lower === "statistics") return "More statistics";
  if (/(?:s|x|ch|sh)$/i.test(trimmed)) return `More ${trimmed}`;
  return `More ${trimmed}s`;
}
