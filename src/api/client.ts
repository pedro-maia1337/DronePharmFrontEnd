import type { HTTPValidationError } from "../types/api";

const JSON_CONTENT_TYPE = "application/json";
const AUTHORIZATION_HEADER = "Authorization";
const CONTENT_TYPE_HEADER = "Content-Type";
const BEARER_PREFIX = "Bearer";

export class ApiError extends Error {
  status: number;
  detail?: HTTPValidationError["detail"];

  constructor(
    status: number,
    message: string,
    detail?: HTTPValidationError["detail"],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

/**
 * Mensagem para o usuário: a explicação do servidor, quando houver, ou `fallback`.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message === `HTTP ${error.status}` ? fallback : error.message;
  }

  return error instanceof Error ? error.message : fallback;
}

function normalizeBaseUrl(baseUrl?: string): string {
  if (baseUrl === undefined) {
    return "";
  }

  return baseUrl.trim().replace(/\/+$/, "");
}

function buildHeaders(init?: RequestInit): Headers {
  const headers = new Headers(init?.headers);
  const token = import.meta.env.VITE_API_TOKEN;

  if (token !== undefined && token.trim() !== "") {
    headers.set(AUTHORIZATION_HEADER, `${BEARER_PREFIX} ${token}`);
  }

  return headers;
}

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get(CONTENT_TYPE_HEADER);

  return contentType?.includes(JSON_CONTENT_TYPE) ?? false;
}

async function parseErrorResponse(response: Response): Promise<never> {
  if (isJsonResponse(response)) {
    // FastAPI envia uma lista nos erros de validação (422 automático) e um texto
    // nos erros de regra de negócio (HTTPException).
    const { detail } = (await response.json()) as {
      detail?: HTTPValidationError["detail"] | string;
    };

    if (typeof detail === "string") {
      throw new ApiError(response.status, detail);
    }

    throw new ApiError(
      response.status,
      detail?.[0]?.msg ?? `HTTP ${response.status}`,
      detail,
    );
  }

  throw new ApiError(response.status, `HTTP ${response.status}`);
}

async function parseSuccessResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  if (isJsonResponse(response)) {
    return (await response.json()) as T;
  }

  return undefined as T;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const baseUrl = normalizeBaseUrl(import.meta.env.VITE_API_URL);
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: buildHeaders(init),
  });

  if (!response.ok) {
    return parseErrorResponse(response);
  }

  return parseSuccessResponse<T>(response);
}
