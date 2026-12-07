import { contentDispositionFilename } from "@/lib/content-calendar/asset-download";
import { verifyDigestAssetToken } from "@/lib/content-calendar/digest-asset-url";
import { getContentCalendarAssetBlob } from "@/lib/content-calendar/repository";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const assetId = url.searchParams.get("asset")?.trim() ?? "";
  const exp = Number(url.searchParams.get("exp"));
  const sig = url.searchParams.get("sig")?.trim() ?? "";

  if (!verifyDigestAssetToken(assetId, exp, sig)) {
    return NextResponse.json({ error: "Invalid or expired link" }, { status: 403 });
  }

  try {
    const blob = await getContentCalendarAssetBlob(assetId);
    if (!blob) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const inline =
      blob.contentType === "application/pdf" ||
      blob.contentType.startsWith("image/") ||
      blob.contentType.startsWith("video/") ||
      blob.contentType.startsWith("audio/");

    const headers: Record<string, string> = {
      "Content-Type": blob.contentType,
      "Cache-Control": "private, max-age=3600",
    };
    const safeName = contentDispositionFilename(blob.filename);
    if (inline) {
      headers["Content-Disposition"] = "inline";
    } else {
      headers["Content-Disposition"] = `attachment; filename="${safeName}"`;
    }
    return new NextResponse(blob.body, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}