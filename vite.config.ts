import { defineConfig } from "vite";

export default defineConfig(({ command, mode }) => {
  const host =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const origin = process.env.SITE_URL || (host ? "https://" + host : "");
  const debug =
    mode === "debug" || (command === "serve" && mode === "development");
  return {
    define: { __DEBUG__: JSON.stringify(debug) },
    appType: "mpa",
    plugins: [
      {
        name: "production-html",
        transformIndexHtml: {
          order: "pre",
          handler(html) {
            html = html.replaceAll(
              "__SITE_ORIGIN__",
              origin ? new URL(origin).origin : "",
            );
            if (debug) return html;
            return html
              .replace(/<!-- debug-start -->[\s\S]*?<!-- debug-end -->/, "")
              .replace(/<link[^>]+debug\.css[^>]+>/, "");
          },
        },
      },
    ],
    build: {
      assetsInlineLimit: 0,
      rolldownOptions: {
        input: debug ? ["index.html", "debug.html"] : ["index.html"],
      },
    },
  };
});
