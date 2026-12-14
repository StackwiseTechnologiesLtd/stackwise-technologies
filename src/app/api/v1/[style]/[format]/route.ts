import { createAvatar, parseSettings, styleIds } from "@oddfolk/avatars";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ style: string; format: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { style, format } = await context.params;

  if (!styleIds.includes(style)) {
    return NextResponse.json({ error: "Unknown style." }, { status: 400 });
  }

  if (format === "json") {
    try {
      const settings = parseSettings(style, new URL(request.url).searchParams);
      return NextResponse.json(settings);
    } catch (error) {
      return avatarErrorResponse(error);
    }
  }

  if (format !== "svg") {
    return NextResponse.json(
      { error: "Only svg and json are supported in-app. Use png via hosted Inkfolk if needed." },
      { status: 400 },
    );
  }

  try {
    const settings = parseSettings(style, new URL(request.url).searchParams);
    const svg = createAvatar(settings);
    const download = new URL(request.url).searchParams.get("download") === "1";

    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
        ...(download
          ? {
              "Content-Disposition": `attachment; filename="${settings.seed}-${style}.svg"`,
            }
          : {}),
      },
    });
  } catch (error) {
    return avatarErrorResponse(error);
  }
}

function avatarErrorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Invalid avatar request.";
  return NextResponse.json({ error: message }, { status: 400 });
}