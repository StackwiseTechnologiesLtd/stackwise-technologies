import fs from "node:fs";

for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq).trim();
  if (!process.env[key]) process.env[key] = trimmed.slice(eq + 1).trim();
}

async function main() {
  const { listOpportunities, getOpportunityDetail, createOpportunityTask, updateOpportunityStage } =
    await import("../src/lib/crm/repository");
  const { buildAgencyAttentionItems } = await import("../src/lib/admin/agency-attention");
  const { getAgencyOverview } = await import("../src/lib/admin/agency-overview");
  const { previewAgencyAlertDigest } = await import("../src/lib/admin/run-agency-alert-digest");

  const tag = "[PHASE_B_TEST]";
  const list = await listOpportunities({ view: "all" });
  const testOpps = list.filter((o) => o.name.includes(tag));
  console.log("B.T2 list count (all)", list.length, "test opps", testOpps.length);

  const huginnView = await listOpportunities({
    view: "high_fit",
    leadSource: "huginn",
  });
  console.log(
    "B.T2 high_fit+huginn",
    huginnView.map((o) => o.name),
  );

  const oppId = testOpps[0]?.id;
  if (!oppId) throw new Error("No test opportunity");

  const task = await createOpportunityTask(oppId, {
    title: `${tag} Follow up`,
    dueAt: new Date().toISOString(),
  });
  console.log("B.T1 task created", task?.id);

  const detail = await getOpportunityDetail(oppId);
  console.log("B.T1 tasks on record", detail?.tasks.length);

  await updateOpportunityStage(oppId, "outreach");
  const afterStage = await getOpportunityDetail(oppId);
  console.log("B.T5 stage", afterStage?.opportunity.stage);

  const overview = await getAgencyOverview();
  const attention = buildAgencyAttentionItems(overview);
  const preview = await previewAgencyAlertDigest();
  console.log("B.T3b/T4 attention items", attention.length, "preview", preview.items.length);
  console.log(
    "parity",
    attention.length === preview.items.length &&
      attention.every((item, i) => item.label === preview.items[i]?.label),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});