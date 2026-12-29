import { env } from "./lib/env.js";
import { buildServer } from "./buildServer.js";

const app = await buildServer();

try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

import { maintain } from "./modules/commitments/settlement.js";
async function sweep() {
  try {
    await maintain();
  } catch {
    app.log.error("Pact maintenance unavailable");
  } finally {
    setTimeout(sweep, 10000).unref();
  }
}
void sweep();
