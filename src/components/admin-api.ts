/** Sends an admin change and returns an error message, or "" on success. */
export async function adminPatch(url: string, body: unknown): Promise<string> {
  try {
    const response = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return "";
    return ((await response.json()) as { error?: string }).error ?? "Could not save.";
  } catch {
    return "Could not save. Check your connection.";
  }
}

export const field = "w-full rounded-lg border border-soil/20 bg-white px-2 py-1.5 text-sm";
export const button = "cursor-pointer rounded-full bg-leaf px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
