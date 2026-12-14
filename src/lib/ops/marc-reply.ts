import type { PendingQuestion } from "@/lib/ops/slack-intent";

export type MarcReply = {
  text: string;
  asked: PendingQuestion;
  later?: () => Promise<MarcReply>;
};