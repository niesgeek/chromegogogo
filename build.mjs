// 构建单文件入口 src/index.js：内嵌 js-yaml + 源列表 + Worker 主逻辑
// Cloudflare Workers Builds 导入仓库时会自动跑 npm run build 再 wrangler deploy。
import { readFileSync, writeFileSync } from "node:fs";

const vendor = readFileSync(new URL("./src/vendor/js-yaml.js", import.meta.url), "utf8");
const sources = readFileSync(new URL("./src/sources.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("./src/worker.js", import.meta.url), "utf8");

const out = [
  "// chromegogogo Worker 入口（构建产物，勿手改；源码见 src/worker.js、src/sources.js）",
  "// 内嵌 js-yaml（MIT）解析 Clash/ShadowQUIC 的 YAML 配置。",
  "const js_yaml_default = (() => {",
  vendor.trimEnd(),
  "return jsYaml;",
  "})();",
  worker.replace(/\/\/ __SOURCES__.*/, () => sources.trimEnd()),
  "",
].join("\n");

writeFileSync(new URL("./src/index.js", import.meta.url), out);
console.log(`built src/index.js (${out.split("\n").length} lines, ${out.length} bytes)`);
