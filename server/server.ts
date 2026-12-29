import type { FastifyInstance } from "fastify";

import configuration from "./configuration.ts";
import logger from "./logger.ts";
import { createHttpServer, registerRoutes, startServer } from "./http/http-server.mjs";
import { createHttpConnector } from "./connector/http-connector.ts";
import { createServices } from "./service/service.mjs";
import { initializeHeader } from "./component/header.ts";
import { initializeFooter } from "./component/footer.ts";

(async function main() {
  const http = createHttpConnector();
  // We need to initialize those components as they are loaded from an
  // external source.
  await Promise.all([
    initializeHeader(http, configuration.server.partialsUrl),
    initializeFooter(http, configuration.server.partialsUrl),
  ]);
  //
  const server = await createHttpServer(configuration);
  registerShutdown(server);
  const services = await createServices(configuration, http);
  // `wrapHandler` is the seam for the golden capture harness
  // (`tools/golden/capture.ts`); the plain server passes the handler through
  // untouched so it carries no dependency on `server/capture/` or `tools/`.
  registerRoutes(configuration, server, services, (handler) => handler);
  startServer(server, configuration);
})();

/**
 * Finish open requests before exit, when asked to stop.
 */
function registerShutdown(server: FastifyInstance): void {
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, async () => {
      logger.info("Received %s, closing the server.", signal);
      try {
        await server.close();
        process.exit(0);
      } catch (error) {
        logger.error(error, "Failed to close the server.");
        process.exit(1);
      }
    });
  }
}
