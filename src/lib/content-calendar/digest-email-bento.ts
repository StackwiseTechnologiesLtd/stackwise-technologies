/** Email-safe bento image layouts (table-based; count-driven like branding picker). */

function escapeAttr(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function tileImg(url: string, heightPx: number, radius: string): string {
  const src = escapeAttr(url);
  return `<img src="${src}" alt="" width="100%" height="${heightPx}" style="display:block;width:100%;height:${heightPx}px;object-fit:cover;border:0;border-radius:${radius};background:#e2e8f0;" />`;
}

const SHELL_OPEN = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:10px 0 0;border-collapse:separate;border-spacing:5px;table-layout:fixed;">`;
const SHELL_CLOSE = `</table>`;

function cell(inner: string, widthPct: string, valign: "top" | "middle" = "top"): string {
  return `<td width="${widthPct}" valign="${valign}" style="padding:0;font-size:0;line-height:0;">${inner}</td>`;
}

/** 1 image — wide hero tile */
function bentoOne(url: string): string {
  return `${SHELL_OPEN}<tr>${cell(tileImg(url, 168, "12px"), "100%")}</tr>${SHELL_CLOSE}`;
}

/** 2 images — large left (~62%) + tall right */
function bentoTwo(a: string, b: string): string {
  const left = tileImg(a, 172, "12px 4px 4px 12px");
  const right = tileImg(b, 172, "4px 12px 12px 4px");
  return `${SHELL_OPEN}<tr>${cell(left, "62%")}${cell(right, "38%")}</tr>${SHELL_CLOSE}`;
}

/** 3 images — hero left spanning two rows + two stacked on the right */
function bentoThree(a: string, b: string, c: string): string {
  const hero = tileImg(a, 176, "12px 4px 4px 12px");
  const top = tileImg(b, 84, "4px 12px 4px 4px");
  const bottom = tileImg(c, 84, "4px 12px 12px 4px");
  const heroCell = `<td rowspan="2" width="58%" valign="top" style="padding:0;font-size:0;line-height:0;">${hero}</td>`;
  return `${SHELL_OPEN}<tr>${heroCell}${cell(top, "42%")}</tr><tr>${cell(bottom, "42%")}</tr>${SHELL_CLOSE}`;
}

export function buildDigestBentoImagesHtml(urls: string[]): string {
  const list = urls.filter(Boolean).slice(0, 3);
  if (list.length === 0) return "";
  if (list.length === 1) return bentoOne(list[0]!);
  if (list.length === 2) return bentoTwo(list[0]!, list[1]!);
  return bentoThree(list[0]!, list[1]!, list[2]!);
}