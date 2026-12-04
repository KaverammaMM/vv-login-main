import type { ApiResponse } from "../../shared/types";

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export async function apiRequest<TBody extends object>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body: TBody
): Promise<{ ok: boolean; result: ApiResponse }> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error(`Expected a JSON API response from ${path} (HTTP ${response.status}).`);
  }

  return {
    ok: response.ok,
    result: (await response.json()) as ApiResponse,
  };
}
