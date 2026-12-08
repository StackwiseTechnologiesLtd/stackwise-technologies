export type NewContractUrlInput = {
  name: string;
  email?: string | null;
  company?: string | null;
  brief?: string | null;
  leadId?: string | null;
};

export function newContractQuery(input: NewContractUrlInput): Record<string, string> {
  const q: Record<string, string> = { name: input.name.trim() };
  if (input.email?.trim()) q.email = input.email.trim();
  if (input.company?.trim()) q.company = input.company.trim();
  if (input.brief?.trim()) q.brief = input.brief.trim().slice(0, 4000);
  if (input.leadId?.trim()) q.leadId = input.leadId.trim();
  return q;
}

export function newContractHref(input: NewContractUrlInput): string {
  const params = new URLSearchParams(newContractQuery(input));
  return `/admin/contracts/new?${params.toString()}`;
}