import { KVNamespace, Request, Response } from "@cloudflare/workers-types";
import { timingSafeEqual } from "crypto";

export default {
  async fetch(req: Request, env: { db: KVNamespace; token: string }) {
    const url = new URL(req.url);
    const token =
      url.searchParams.get("token") || req.headers.get("token") || "";
    if (!timingSafeEqual(Buffer.from(token), Buffer.from(env.token)))
      return new Response(null, { status: 403 });

    const keys = (await env.db.list<string>()).keys;
    const sub_names = keys.map((key) => key["name"]);
    const nodes = (
      await Promise.all(
        sub_names.map(async (sub_name) => {
          const raw_config = await env.db.get(sub_name);
          if (!raw_config) return [];

          const config: {
            sub: string;
            nodes: string[];
            exclude: string[];
            prefix: string;
          } = JSON.parse(raw_config);
          if (!config.sub) config.sub = "";
          if (!Array.isArray(config.nodes)) config.nodes = [];
          if (!Array.isArray(config.exclude)) config.exclude = [];
          if (!config.prefix) config.prefix = "";

          const nodes: string[] = config.nodes;
          if (config.sub !== "") {
            const proxyurl = new URL(
              "https://vercel-tiny-apis.vercel.app/proxy",
            );

            proxyurl.searchParams.set("url", config.sub);
            const resp = await fetch(proxyurl, {
              headers: {
                "User-Agent": "v2rayN/7.25.6",
              },
            });

            if (resp.ok) {
              let content = await resp.text();
              if (!content.includes("://")) content = atob(content);
              nodes.push(...content.replaceAll("\r\n", "\n").split("\n"));
            }
          }

          return nodes
            .filter((node) => node)
            .map((node) => {
              const idx = node.indexOf("#");
              const node_url = idx === -1 ? node : node.slice(0, idx);
              const node_name = idx === -1 ? "" : node.slice(idx + 1);

              return config.exclude.some((item) => node_name.includes(item))
                ? ""
                : node_url +
                    "#" +
                    (config.prefix ? config.prefix + " - " : "") +
                    node_name;
            })
            .filter((node) => node);
        }),
      )
    ).flat();

    return new Response(nodes.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=UTF-8",
      },
    });
  },
};
