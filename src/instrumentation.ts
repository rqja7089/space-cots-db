export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const offline =
    process.env.OFFLINE_MODE === "1" ||
    process.env.OFFLINE_MODE === "true" ||
    process.env.OFFLINE_MODE === "yes";

  if (!offline) return;

  const { ensureOfflineDbReady } = await import("@/lib/offline-db");
  await ensureOfflineDbReady();
}
