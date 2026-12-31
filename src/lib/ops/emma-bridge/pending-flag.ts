/**
 * Emma bridge pending flag, kept in MarcSocket Durable Object storage so an
 * idle Emma poll never queries Neon (December quota lesson: background
 * ticking kept Neon awake past its free allowance).
 *
 * Flag semantics: true when at least one queued, unexpired request exists.
 * Set on enqueue, recomputed after claim/complete/fail/cancel/expire.
 * In local dev (no DO binding) an in-process fallback keeps the loop working.
 */

export type EmmaPendingFlagBackend = {
  get: () => Promise<boolean>;
  set: (pending: boolean) => Promise<void>;
};

let memoryFlag = false;
const memoryBackend: EmmaPendingFlagBackend = {
  get: async () => memoryFlag,
  set: async (pending) => {
    memoryFlag = pending;
  },
};

let testBackend: EmmaPendingFlagBackend | null = null;

/** Test seam: inject a fake flag backend (null restores the default). */
export function setEmmaPendingFlagBackendForTests(
  backend: EmmaPendingFlagBackend | null,
): void {
  testBackend = backend;
}

type MarcSocketStub = {
  fetch: (input: string, init?: RequestInit) => Promise<Response>;
};
type MarcSocketBinding = {
  getByName: (name: string) => MarcSocketStub;
};

async function marcSocketStub(): Promise<MarcSocketStub | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const binding = (env as { MARC_SOCKET?: MarcSocketBinding }).MARC_SOCKET;
    return binding ? binding.getByName("marc") : null;
  } catch {
    return null;
  }
}

async function backend(): Promise<EmmaPendingFlagBackend> {
  if (testBackend) return testBackend;
  const stub = await marcSocketStub();
  if (!stub) return memoryBackend;
  return {
    get: async () => {
      const response = await stub.fetch("https://marc.internal/emma-pending");
      const payload = (await response.json()) as { pending?: unknown };
      return payload.pending === true;
    },
    set: async (pending) => {
      await stub.fetch("https://marc.internal/emma-pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pending }),
      });
    },
  };
}

export async function getEmmaPendingFlag(): Promise<boolean> {
  return (await backend()).get();
}

export async function setEmmaPendingFlag(pending: boolean): Promise<void> {
  await (await backend()).set(pending);
}
