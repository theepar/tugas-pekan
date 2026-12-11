import { BOOK_CATEGORIES } from "../books/book.dto";

export interface BookDraft {
  title: string;
  author: string;
  year: number;
  category: string;
}

export interface NormalizedBookResult {
  draft: BookDraft;
  warnings: string[];
  usedFallback: boolean;
}

const FALLBACK_TITLE = "Judul belum terdeteksi";
const FALLBACK_AUTHOR = "Tidak diketahui";
const FALLBACK_CATEGORY = "Lainnya";

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const tryParse = (candidate: string): Record<string, unknown> | null => {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(cleaned);
  if (direct) return direct;

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return tryParse(cleaned.slice(start, end + 1));
  }

  return null;
}

function normalizeYear(value: unknown, currentYear: number): {
  year: number;
  fallback: boolean;
} {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d{4}$/.test(value.trim())
        ? Number.parseInt(value.trim(), 10)
        : Number.NaN;

  if (Number.isInteger(numeric) && numeric >= 1000 && numeric <= currentYear) {
    return { year: numeric, fallback: false };
  }

  return { year: currentYear, fallback: true };
}

function normalizeCategory(value: unknown): {
  category: string;
  fallback: boolean;
} {
  const text = sanitizeText(value, 50).toLowerCase();
  const matched = BOOK_CATEGORIES.find(
    (category) => category.toLowerCase() === text,
  );

  if (matched) {
    return { category: matched, fallback: false };
  }

  return { category: FALLBACK_CATEGORY, fallback: true };
}

export function normalizeBookDraft(rawText: string): NormalizedBookResult {
  const currentYear = new Date().getFullYear();
  const warnings: string[] = [];

  const parsed = extractJsonObject(rawText);
  if (!parsed) {
    return {
      draft: {
        title: FALLBACK_TITLE,
        author: FALLBACK_AUTHOR,
        year: currentYear,
        category: FALLBACK_CATEGORY,
      },
      warnings: [
        "Output model tidak berformat JSON valid. Nilai fallback aman diterapkan pada seluruh field.",
      ],
      usedFallback: true,
    };
  }

  const rawTitle = sanitizeText(parsed.title, 150);
  const title = rawTitle || FALLBACK_TITLE;
  if (!rawTitle) {
    warnings.push("Judul tidak ditemukan atau tidak valid, menggunakan nilai fallback.");
  }

  const rawAuthor = sanitizeText(parsed.author, 120);
  const author = rawAuthor || FALLBACK_AUTHOR;
  if (!rawAuthor) {
    warnings.push("Penulis tidak ditemukan atau tidak valid, menggunakan nilai fallback.");
  }

  const yearResult = normalizeYear(parsed.year, currentYear);
  if (yearResult.fallback) {
    warnings.push(
      `Tahun terbit tidak valid (harus 1000-${currentYear}), menggunakan fallback ${currentYear}.`,
    );
  }

  const categoryResult = normalizeCategory(parsed.category);
  if (categoryResult.fallback) {
    warnings.push(
      `Kategori tidak sesuai daftar valid, menggunakan fallback "${FALLBACK_CATEGORY}".`,
    );
  }

  return {
    draft: {
      title,
      author,
      year: yearResult.year,
      category: categoryResult.category,
    },
    warnings,
    usedFallback: warnings.length > 0,
  };
}
