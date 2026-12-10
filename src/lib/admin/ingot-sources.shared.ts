/** Paths friendly for this repo when pasting outside the ingot folder. */
export function formatIngotPasteSource(source: string): string {
  return source.replace(/from ["']\.\/([^"']+)["']/g, 'from "@/components/ingot/$1"');
}

export function ingotCliAddCommand(slug: string): string {
  return `npm run ingot:add -- ${slug}`;
}