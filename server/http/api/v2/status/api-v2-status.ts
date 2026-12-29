import type { FastifyReply, FastifyRequest } from "fastify";

/**
 * Tell that the application is running, used by Kubernetes probes.
 * Must not depend on other services, as their outage would cause
 * a restart of all application instances.
 */
export default function createHandler() {
  return {
    "path": "api/v2/status",
    // Do not log every probe.
    "logLevel": "warn",
    "handler": async (_request: FastifyRequest, reply: FastifyReply) => {
      reply
        .code(200)
        .header("Content-Type", "application/json; charset=utf-8")
        .header("Cache-Control", "no-store")
        .send({ "status": "ok" });
    },
  };
}
