import { CitationRecord } from "../types";
import { TranslationKeys } from "../i18n";

type T = (key: keyof TranslationKeys) => string;

interface CrossRefAuthor {
  family?: string;
  name?: string;
  given?: string;
}

interface OpenLibraryAuthor {
  name?: string;
}

/** OpenLibrary returns "Family, Given" (sometimes "Given Family"). */
const splitDisplayName = (display: string): { family: string; given?: string } => {
  const cleaned = display.replace(/\s*\(.*?\)\s*/g, "").trim();
  if (cleaned.includes(",")) {
    const [family, given] = cleaned.split(",");
    return { family: family.trim(), given: given?.trim() || undefined };
  }
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return { family: cleaned };
  return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(" ") };
};

const crossRefYear = (item: Record<string, unknown>): string | undefined => {
  const published = item.published as { "date-parts"?: number[][] } | undefined;
  const parts = published?.["date-parts"];
  const year = parts && parts[0] && parts[0][0];
  return typeof year === "number" ? String(year) : undefined;
};

export const fetchFromCrossRef = async (doi: string, _lang: unknown, t: T): Promise<CitationRecord> => {
  const response = await fetch(`https://api.crossref.org/works/${doi}`);
  if (!response.ok) throw new Error(t("no_article_found"));
  const data = await response.json();
  const item = data.message as Record<string, unknown>;

  const authors = Array.isArray(item.author)
    ? (item.author as CrossRefAuthor[])
        .map((a) =>
          a.family
            ? { family: a.family, given: a.given }
            : splitDisplayName(a.name ?? t("not_available")),
        )
        .filter((a) => a.family.length > 0)
    : [];

  const containerTitle = item["container-title"] as string[] | undefined;

  return {
    kind: "article",
    authors,
    year: crossRefYear(item),
    title: (item.title as string[] | undefined)?.[0] ?? t("no_title"),
    container: containerTitle?.[0] ?? "",
    volume: (item.volume as string) || "",
    issue: (item.issue as string) || "",
    pages: (item.page as string) || "",
    doi,
    url: (item.URL as string) || `https://doi.org/${doi}`,
    sourceId: doi,
  };
};

export const fetchFromOpenLibrary = async (
  isbn: string,
  _lang: unknown,
  t: T,
): Promise<CitationRecord> => {
  const normalized = isbn.replace(/-/g, "");
  const response = await fetch(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${normalized}&format=json&jscmd=data`,
  );
  if (!response.ok) throw new Error(t("general_error"));
  const data = await response.json();
  const item = data[`ISBN:${normalized}`];
  if (!item) throw new Error(t("no_book_found"));

  const authors = Array.isArray(item.authors)
    ? (item.authors as OpenLibraryAuthor[])
        .filter((a) => a.name)
        .map((a) => splitDisplayName(a.name as string))
    : [];

  const yearMatch = item.publish_date ? String(item.publish_date).match(/\d{4}/) : null;
  const publishers = item.publishers as { name?: string }[] | undefined;

  return {
    kind: "book",
    authors,
    year: yearMatch ? yearMatch[0] : undefined,
    title: item.title ?? t("no_title"),
    publisher: publishers?.[0]?.name ?? t("no_publisher"),
    isbn,
    sourceId: isbn,
  };
};

/** DOI -> article record, ISBN -> book record. */
export const fetchCitationRecord = (input: string, lang: unknown, t: T): Promise<CitationRecord> => {
  const trimmed = input.trim();
  if (trimmed.startsWith("10.")) return fetchFromCrossRef(trimmed, lang, t);
  if (/^\d{10}(\d{3})?$/.test(trimmed.replace(/-/g, ""))) {
    return fetchFromOpenLibrary(trimmed, lang, t);
  }
  return Promise.reject(new Error(t("invalid_format_error")));
};
