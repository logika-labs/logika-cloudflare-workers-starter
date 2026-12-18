import { AsyncLocalStorage } from "node:async_hooks";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import { withLogika } from "logika-otel/edge";
import ledger from "../logika.json";
import pkg from "../package.json";

interface Env {
  OTEL_EXPORTER_OTLP_HEADERS?: string;
  LOGIKA_COMMIT?: string;
}

const tracer = trace.getTracer("starter");

const USAGE = `POST /orders with {"amount": 12.5} places an order.
An amount of 0 or less breaks the ledger's rule, and Logika raises an issue.
`;

export default {
  fetch: withLogika(
    () => ({ serviceVersion: pkg.version, ledger, AsyncLocalStorage }),
    async (request: Request, _env: Env, _ctx: ExecutionContext) => {
      const url = new URL(request.url);
      if (request.method === "POST" && url.pathname === "/orders") {
        return placeOrder(request);
      }
      return new Response(USAGE, { headers: { "content-type": "text/plain" } });
    },
  ),
} satisfies ExportedHandler<Env>;

async function placeOrder(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    amount?: unknown;
  } | null;
  const amount = Number(body?.amount);
  if (!Number.isFinite(amount)) {
    return Response.json(
      { error: 'send {"amount": 12.5}' },
      { status: 400 },
    );
  }
  const order_id = crypto.randomUUID();
  return tracer.startActiveSpan(
    "order",
    { attributes: { order_id, amount: amount.toFixed(2) } },
    async (span) => {
      try {
        // Store the order here: whatever this awaits is inside the span.
        return Response.json({ order_id, amount }, { status: 201 });
      } catch (error) {
        span.recordException(error as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw error;
      } finally {
        span.end();
      }
    },
  );
}
