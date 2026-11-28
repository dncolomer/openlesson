import { logger } from "@/lib/observability/logger";

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const otelEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
  const sentryDsn = process.env.SENTRY_DSN?.trim();
  if (otelEndpoint || sentryDsn) {
    logger.info("observability.registered", {
      otelConfigured: Boolean(otelEndpoint),
      sentryConfigured: Boolean(sentryDsn),
    });
  }
}

export async function onRequestError(
  err: { digest?: string } & Error,
  request: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  context: { routerKind: string; routePath: string; routeType: string },
): Promise<void> {
  const rawId = request.headers["x-request-id"];
  const requestId = Array.isArray(rawId) ? rawId[0] : rawId;
  logger.error("request.unhandled_error", {
    requestId,
    method: request.method,
    path: request.path,
    routePath: context.routePath,
    routeType: context.routeType,
    digest: err.digest,
    error: err,
  });
}
