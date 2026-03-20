import { NextResponse } from "next/server";

function extractMeta(html: string, name: string) {
  const patterns = [
    new RegExp(
      `<meta[^>]+property=["']${name}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${name}["'][^>]*>`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${name}["'][^>]*>`,
      "i"
    ),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return match[1];
  }

  return "";
}

function extractTitle(html: string) {
  const match = html.match(/<title[^>]*>(.*?)<\/title>/i);
  return match?.[1]?.trim() ?? "";
}

function stripHtml(text: string) {
  return text
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractBodySnippet(html: string) {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (!bodyMatch?.[1]) return "";

  const plain = stripHtml(bodyMatch[1]);
  return plain.slice(0, 1200);
}

function normalizeSpaces(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function extractPrice(text: string) {
  const patterns = [
    /¥\s?([\d,]+)/,
    /￥\s?([\d,]+)/,
    /価格[:：]?\s?([\d,]+)\s?円/,
    /([\d,]+)\s?円/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const num = Number(match[1].replace(/,/g, ""));
      if (!Number.isNaN(num)) return num;
    }
  }

  return null;
}

function extractSize(text: string) {
  const patterns = [
    /(幅\s?\d+(\.\d+)?\s?cm)/,
    /(高さ\s?\d+(\.\d+)?\s?cm)/,
    /(奥行\s?\d+(\.\d+)?\s?cm)/,
    /(\d+\s?[×xX]\s?\d+\s?[×xX]\s?\d+\s?mm)/,
    /(\d+\s?[×xX]\s?\d+\s?[×xX]\s?\d+\s?cm)/,
    /(約?\s?\d+(\.\d+)?\s?cm)/,
  ];

  const found: string[] = [];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1] && !found.includes(match[1])) {
      found.push(match[1]);
    }
  }

  return found.join(" / ");
}

function guessGeneralName(text: string) {
  const candidates = [
    "冷凍冷蔵庫",
    "冷蔵庫",
    "ドラム式洗濯機",
    "洗濯機",
    "電子レンジ",
    "オーブンレンジ",
    "ロフトベッド",
    "ベッドフレーム",
    "マットレス",
    "デスク",
    "本棚",
    "カウンターテーブル",
    "チェア",
    "掃除機",
  ];

  for (const candidate of candidates) {
    if (text.includes(candidate)) return candidate;
  }

  return "";
}

function cleanProductName(title: string) {
  return normalizeSpaces(
    title
      .replace(/\s*[\-|｜|]\s*.*/g, "")
      .replace(/\s*【.*?】/g, "")
      .trim()
  );
}

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "URLがありません" },
        { status: 400 }
      );
    }

    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "ページの取得に失敗しました" },
        { status: 400 }
      );
    }

    const html = await response.text();

    const rawTitle =
      extractMeta(html, "og:title") ||
      extractMeta(html, "twitter:title") ||
      extractTitle(html);

    const description =
      extractMeta(html, "og:description") ||
      extractMeta(html, "description") ||
      extractMeta(html, "twitter:description") ||
      "";

    const imageUrl =
      extractMeta(html, "og:image") || extractMeta(html, "twitter:image");

    const bodySnippet = extractBodySnippet(html);
    const combinedText = normalizeSpaces(
      [rawTitle, description, bodySnippet].filter(Boolean).join(" ")
    );

    const productName = cleanProductName(rawTitle || "");
    const generalName = guessGeneralName(combinedText);
    const price = extractPrice(combinedText);
    const size = extractSize(combinedText);

    let noteParts = [];
    if (description) noteParts.push(description);
    if (size) noteParts.push(`サイズ候補: ${size}`);
    if (price) noteParts.push(`価格候補: ${price.toLocaleString()}円`);

    const note = normalizeSpaces(noteParts.join(" / "));

    return NextResponse.json({
      productName: productName || "",
      generalName: generalName || "",
      price,
      size: size || "",
      note: note || "",
      imageUrl: imageUrl || "",
      url,
    });
  } catch (error) {
    console.error("parse-item error:", error);

    return NextResponse.json(
      { error: "URLの解析に失敗しました" },
      { status: 500 }
    );
  }
}