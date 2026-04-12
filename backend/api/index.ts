import type { IncomingMessage, ServerResponse } from "node:http";

import { buildServer } from "../src/app.js";

let appPromise: ReturnType<typeof buildServer> | null = null;

const getApp = async () => {
  if (!appPromise) {
    appPromise = buildServer().then(async (app) => {
      await app.ready();
      return app;
    });
  }

  return appPromise;
};

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse<IncomingMessage>,
) {
  const app = await getApp();
  app.server.emit("request", request, response);
}
