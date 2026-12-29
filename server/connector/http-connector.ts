
const DEFAULT_TIMEOUT_MS = 10_000;

export function createHttpConnector(
  defaultTimeoutMs: number = DEFAULT_TIMEOUT_MS,
): HttpConnector {
  return new DefaultHttpConnector(defaultTimeoutMs);
}

export interface HttpRequestOptions {

  headers?: Record<string, string>;

  /**
   * Use "error" to fail on a redirect, default is "follow".
   */
  redirect?: "follow" | "error";

  /**
   * Time limit for the whole request, including reading of the content.
   */
  timeoutMs?: number;
}

export interface HttpConnector {

  /**
   * Fetch and return content from given URL.
   * @throws When there is no response, or the request times out.
   */
  fetch(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
}

export interface HttpResponse {

  /**
   * HTTP status code.
   */
  status: number;

  /**
   * Convert content to JSON.
   */
  json: () => Promise<unknown>;

  /**
   * Read content as a text.
   */
  text: () => Promise<string>;
}

/**
 * Use this error to report failed HTTP request.
 */
export class HttpFailed extends Error {
  constructor(response: HttpResponse, message: string) {
    super(`HTTP request failed with status ${response.status}: ${message}`);
  }
}

class DefaultHttpConnector implements HttpConnector {
  private readonly defaultTimeoutMs: number;

  constructor(defaultTimeoutMs: number) {
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  fetch(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse> {
    return fetch(url, {
      headers: options.headers,
      redirect: options.redirect ?? "follow",
      signal: AbortSignal.timeout(options.timeoutMs ?? this.defaultTimeoutMs),
    });
  }
}

export function hasRequestFailed(response: HttpResponse): boolean {
  return response.status > 299;
}
