import axios from "axios";

/** A failed request. `message` is always safe to show to the shopper. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** The backend's whole answer, for the few places that need more than the message. */
    readonly data?: unknown,
  ) {
    super(message);
  }
}

/** The message to show for a failure of any kind. */
export const errorText = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";

/**
 * Every call from the browser to the backend goes through here. next.config.ts
 * forwards /api to the backend, so the login cookie belongs to our own site.
 */
export const api = axios.create({ baseURL: "/api", timeout: 15_000 });

// Every failure reaches the page as an ApiError with a message ready to show.
api.interceptors.response.use(undefined, (error: unknown) => {
  const response = axios.isAxiosError(error) ? error.response : undefined;
  if (!response || response.status >= 500) {
    throw new ApiError("We can't reach the store right now. Please try again in a moment.", response?.status ?? 0);
  }
  // The backend sends one message, or a list when several fields are wrong.
  const message: unknown = [response.data?.message].flat()[0];
  throw new ApiError(
    typeof message === "string" ? message : "Something went wrong. Please try again.",
    response.status,
    response.data,
  );
});
