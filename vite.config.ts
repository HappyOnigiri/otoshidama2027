import { defineConfig } from "vite";

export default defineConfig(({ command, mode }) => {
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
