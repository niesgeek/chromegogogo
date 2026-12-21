// Worker 集成测试：mock fetch + KV，全部假凭据
import assert from "node:assert";
import worker from "../src/index.js";

const hy2cfg = JSON.stringify({ server: "203.0.113.12:443", auth: "fake-hy2",
  bandwidth: { up: "100 mbps", down: "200 mbps" }, tls: { sni: "cdn.example.net", insecure: true } });
let fetchCalls = [];
globalThis.fetch = async (url) => {
  fetchCalls.push(String(url));
  return { ok: true, status: 200, text: async () => hy2cfg };
};
const kvStore = new Map();
const env = {
  DEBUG_TOKEN: "test-token",
  SUB_KV: {
    async get(k, type) { const v = kvStore.get(k); return v === undefined ? null : (type === "json" ? JSON.parse(v) : v); },
    async put(k, v) { kvStore.set(k, v); },
  },
};
const ctx = { waitUntil(p) { this.p = p; } };

let resp = await worker.fetch(new Request("https://sub.example.workers.dev/raw"), env, ctx);
let body = await resp.text();
assert.equal(resp.status, 200, body);
assert.ok(body.startsWith("hy2://fake-hy2@203.0.113.12:443"), body);
assert.ok(body.includes("sni=cdn.example.net") && body.includes("insecure=1"), body);
console.log("ok - /raw 冷启动抓取+渲染");

resp = await worker.fetch(new Request("https://sub.example.workers.dev/"), env, ctx);
body = await resp.text();
assert.ok(Buffer.from(body, "base64").toString().startsWith("hy2://"), body);
console.log("ok - / base64 订阅");

resp = await worker.fetch(new Request("https://sub.example.workers.dev/clash.yaml"), env, ctx);
body = await resp.text();
assert.ok(body.includes("type: hysteria2") && body.includes("proxy-groups:") && body.includes("MATCH,节点选择"), body);
console.log("ok - /clash.yaml");

resp = await worker.fetch(new Request("https://sub.example.workers.dev/debug"), env, ctx);
assert.equal(resp.status, 403);
resp = await worker.fetch(new Request("https://sub.example.workers.dev/debug?token=test-token"), env, ctx);
body = await resp.text();
const dbg = JSON.parse(body);
assert.equal(dbg.totalNodes, 1);
assert.equal(dbg.sources[0].via, "gitlab");
console.log("ok - /debug 鉴权与状态");

// 主源失败切镜像 + 失败保留旧节点
globalThis.fetch = async (url) => {
  if (String(url).includes("gitlab.com")) return { ok: false, status: 404, text: async () => "not found" };
  return { ok: true, status: 200, text: async () => hy2cfg };
};
resp = await worker.fetch(new Request("https://sub.example.workers.dev/update?token=test-token"), env, ctx);
body = await resp.text();
assert.ok(JSON.parse(body).refreshed[0].via === "mirror", body);
console.log("ok - 主源失败切镜像");

globalThis.fetch = async () => ({ ok: false, status: 500, text: async () => "err" });
resp = await worker.fetch(new Request("https://sub.example.workers.dev/update?token=test-token"), env, ctx);
resp = await worker.fetch(new Request("https://sub.example.workers.dev/raw"), env, ctx);
body = await resp.text();
assert.ok(body.startsWith("hy2://"), "旧节点应保留: " + body);
console.log("ok - 全部失败时保留 last-good");

console.log("\nWORKER TESTS PASSED");
