declare module "cloudflare:workers" {
  export abstract class DurableObject<Env = Record<string, unknown>> {
    ctx: {
      storage: {
        get<T>(key: string): Promise<T | undefined>;
        put(key: string, value: unknown): Promise<void>;
        delete(key: string): Promise<boolean>;
        setAlarm(scheduledTime: number): Promise<void>;
      };
      waitUntil(promise: Promise<unknown>): void;
    };
    env: Env;
    constructor(ctx: DurableObject<Env>["ctx"], env: Env);
  }
}
