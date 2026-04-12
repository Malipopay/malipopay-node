import { Webhooks } from "./index";
import { MaliPoPayError } from "../errors";
import type { IncomingMessage, ServerResponse } from "node:http";

export interface WebhookMiddlewareOptions {
  secret: string;
  signatureHeader?: string;
}

type NextFunction = (err?: unknown) => void;

interface MaliPoPayRequest extends IncomingMessage {
  body?: unknown;
  malipopayEvent?: ReturnType<Webhooks["constructEvent"]>;
}

function getRawBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export function webhookMiddleware(options: WebhookMiddlewareOptions) {
  const webhooks = new Webhooks(options.secret);
  const header = options.signatureHeader || "x-malipopay-signature";

  return async (
    req: MaliPoPayRequest,
    res: ServerResponse,
    next: NextFunction
  ) => {
    try {
      const signature = req.headers[header];
      if (!signature || typeof signature !== "string") {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Missing webhook signature" }));
        return;
      }

      const rawBody = await getRawBody(req);
      const event = webhooks.constructEvent(rawBody, signature);
      req.malipopayEvent = event;
      next();
    } catch (err) {
      if (err instanceof MaliPoPayError) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
        return;
      }
      next(err);
    }
  };
}
