import { avatarUrlForAdminMember } from "@/lib/avatars/member-avatar";

/** Synthetic admin directory row — Marc (Slack / Worker marketing ops). Not an OTP login. */
export const MARC_STACKWISE_MEMBER = {
  email: "marc.anthony@stackwise.com",
  label: "Marc Anthony",
  avatarGender: "masculine" as const,
  role: "Marketing ops agent",
};

export type SystemAdminMemberRow = {
  email: string;
  label: string;
  avatarGender: "masculine";
  role: string;
  avatarUrl: string;
};

export function listSystemAdminMembers(): SystemAdminMemberRow[] {
  const marc = MARC_STACKWISE_MEMBER;
  return [
    {
      ...marc,
      avatarUrl: avatarUrlForAdminMember(
        marc.email,
        marc.label,
        marc.avatarGender,
      ),
    },
  ];
}
