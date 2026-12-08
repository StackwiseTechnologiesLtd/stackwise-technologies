/** Slack mrkdwn, same rules Marc already uses in the persona bot. */
export function toSlackMrkdwn(text: string): string {
  return text
    .replace(/<@(U[A-Z0-9]+)>\s*\([^)]+\)/g, "<@$1>")
    .replace(/\*\*(.+?)\*\*/g, "*$1*")
    .replace(/^#{1,6}\s+(.+)$/gm, "*$1*");
}
