import { KVNamespace, Request } from "@cloudflare/workers-types";

export default {
  async fetch(req: Request, env: { db: KVNamespace }) {},
};
