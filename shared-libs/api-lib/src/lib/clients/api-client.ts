import type { APIRequestContext, APIResponse } from "@playwright/test";

// Supported HTTP methods
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// Reuse Playwright's own request options type
export type ApiRequestOptions = NonNullable<
  Parameters<APIRequestContext["fetch"]>[1]
>;

const MUTATING_METHODS = new Set<HttpMethod>(["POST", "PUT", "PATCH", "DELETE"]);

export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}
  async send(
    method: HttpMethod,
    endpoint: string,
    options: ApiRequestOptions = {},
  ): Promise<APIResponse> {
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    const hasCsrfHeader = Object.keys(headers).some(
      (key) => key.toLowerCase() === "x-csrf-token",
    );

    if (MUTATING_METHODS.has(method) && !hasCsrfHeader) {
      const { cookies } = await this.request.storageState();
      const csrfCookie = cookies.find((cookie) => cookie.name === "csrf_token");
      if (csrfCookie?.value) {
        headers["x-csrf-token"] = csrfCookie.value;
      }
    }

    return this.request.fetch(endpoint, {
      ...options,
      headers,
      method,
    });
  }
}
