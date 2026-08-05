/**
 * Convert Word documents to PDF via ConvertAPI (Vercel-compatible).
 * Requires CONVERTAPI_SECRET in the environment.
 */
export async function convertWordToPdf(
  buffer: Buffer,
  fileName: string,
): Promise<{ buffer: Buffer; fileName: string }> {
  const secret = process.env.CONVERTAPI_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "Word→PDF 변환에는 CONVERTAPI_SECRET 환경변수가 필요합니다. PDF를 직접 업로드하거나 ConvertAPI 키를 설정하세요.",
    );
  }

  const lower = fileName.toLowerCase();
  const from = lower.endsWith(".doc") && !lower.endsWith(".docx") ? "doc" : "docx";
  const url = `https://v2.convertapi.com/convert/${from}/to/pdf?Secret=${encodeURIComponent(secret)}`;

  const form = new FormData();
  form.append(
    "File",
    new Blob([new Uint8Array(buffer)], {
      type:
        from === "docx"
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "application/msword",
    }),
    fileName,
  );
  form.append("StoreFile", "false");

  const res = await fetch(url, { method: "POST", body: form });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Word→PDF 변환 실패 (${res.status})${text ? `: ${text.slice(0, 200)}` : ""}`,
    );
  }

  const json = (await res.json()) as {
    Files?: Array<{ FileData?: string; FileName?: string }>;
  };
  const file = json.Files?.[0];
  if (!file?.FileData) {
    throw new Error("Word→PDF 변환 응답에 파일이 없습니다.");
  }

  const pdfName =
    file.FileName?.replace(/[^\w.\-()+ ]/g, "_") ||
    fileName.replace(/\.(docx?|DOCX?)$/, "") + ".pdf";

  return {
    buffer: Buffer.from(file.FileData, "base64"),
    fileName: pdfName.endsWith(".pdf") ? pdfName : `${pdfName}.pdf`,
  };
}

export function isWordFile(fileName: string, contentType?: string | null) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) return true;
  const type = (contentType ?? "").toLowerCase();
  return (
    type.includes("wordprocessingml") ||
    type === "application/msword" ||
    type.includes("application/vnd.ms-word")
  );
}

export function isPdfFile(fileName: string, contentType?: string | null) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return true;
  return (contentType ?? "").toLowerCase().includes("application/pdf");
}
