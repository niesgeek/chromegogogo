// 新增上游格式样本：mieru/trojan/ss-core/ss-gui/v2rayN-gui/naive/hy1-native/metawj
import assert from "node:assert";
const { __test } = await import("../src/index.js");
const { parseContent, renderShareLink, renderClashYaml, assignNames, SOURCES } = __test;
const src = (id, path) => ({ id, path });
let passed = 0;
const check = (name, cond, extra = "") => { assert.ok(cond, `${name} FAILED ${extra}`); passed++; console.log("ok -", name); };

check("源列表 108 个且 id 唯一", SOURCES.length === 108 && new Set(SOURCES.map((s) => s.id)).size === 108, String(SOURCES.length));
check("源列表含 ip 层与根目录", SOURCES.some((s) => s.path === "backup/img/1/2/ip/hysteria/1/config.json")
  && SOURCES.some((s) => s.path === "clash/config.yaml")
  && SOURCES.some((s) => s.path === "v2rayN/8/guiNConfig.json")
  && SOURCES.some((s) => s.path === "SS/ssconfig.txt"));

let r = parseContent(JSON.stringify({
  profiles: [{ profileName: "default", user: { name: "fakeuser", password: "fakepass" },
    servers: [{ ipAddress: "203.0.113.30", domainName: "", portBindings: [{ port: 2096, protocol: "TCP" }] }],
    mtu: 1400, multiplexing: { level: "MULTIPLEXING_LOW" } }],
  activeProfile: "default", rpcPort: 8964, socks5Port: 1080,
}), src("mieru-1", "mieru/1/config.json"));
check("mieru 解析", r.nodes.length === 1 && r.format === "mieru-native", JSON.stringify(r.dropped));
check("mieru clash", renderClashYaml(assignNames(r.nodes), Date.now()).includes("type: mieru"));

r = parseContent(JSON.stringify({
  run_type: "client", local_addr: "127.0.0.1", local_port: 1080,
  remote_addr: "203.0.113.31", remote_port: 443, password: ["fakepass"],
  ssl: { verify: true, sni: "cdn.example.net", alpn: ["h2", "http/1.1"] },
}), src("trojan", "trojan/config.json"));
check("trojan native", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).startsWith("trojan://fakepass@203.0.113.31:443"), r.format);

r = parseContent(JSON.stringify({
  server: "203.0.113.32", server_port: 8388, local_address: "127.0.0.1", local_port: 1080,
  password: "fakepass", method: "aes-256-gcm", timeout: 300,
}), src("ssrot", "SSROT/config.json"));
check("ss core", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).startsWith("ss://"), r.format);

const ssGui = Buffer.from(JSON.stringify({ version: "4.0", configs: [
  { server: "203.0.113.33", server_port: 8388, password: "fakepass", method: "chacha20-ietf-poly1305",
    plugin: "obfs-local", plugin_opts: "obfs=tls;obfs-host=cdn.example.net", remarks: "ss-node" },
], index: 0 })).toString("base64");
r = parseContent(ssGui, src("ss-txt", "SS/ssconfig.txt"));
check("ssconfig.txt base64-json + plugin", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).includes("plugin=obfs-local"), r.format);

r = parseContent(JSON.stringify({ vmess: [
  { configType: 1, address: "203.0.113.34", port: 443, id: "11111111-2222-3333-4444-555555555555",
    alterId: 0, security: "auto", network: "ws", remarks: "gui-node", requestHost: "cdn.example.net",
    path: "/ws", streamSecurity: "tls", sni: "cdn.example.net" },
], inbound: [], logEnabled: false }), src("v2rayn-gui-3", "v2rayN/3/guiNConfig.json"));
check("v2rayN gui vmess", r.nodes.length === 1 && r.nodes[0].protocol === "vmess" && r.nodes[0].network === "ws", JSON.stringify(r.dropped));

r = parseContent(JSON.stringify({ listen: "socks://127.0.0.1:1080", proxy: "https://fakeuser:fakepass@203.0.113.35:443" }),
  src("naiveproxy", "naiveproxy/config.json"));
check("naive native", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).startsWith("naive+https://fakeuser:fakepass@203.0.113.35:443"), r.format);
check("naive 不进 clash yaml", !renderClashYaml(r.nodes, Date.now()).includes("naive"));

r = parseContent(JSON.stringify({
  server: "203.0.113.36:443", protocol: "udp", auth_str: "fake-auth", alpn: "h3",
  server_name: "cdn.example.net", insecure: true, up_mbps: 50, down_mbps: 100,
  socks5_listen: "127.0.0.1:1080", obfs: "fake-obfs",
}), src("hysteria-1", "hysteria/config.json"));
check("hy1 native flat", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).includes("auth=fake-auth"), r.format);

r = parseContent("proxies:\n  - {name: m, type: hysteria, server: 203.0.113.37, port: 443, auth_str: fake-auth, sni: cdn.example.net, skip-cert-verify: true, alpn: [h3], protocol: udp, up: 50, down: 100}\n",
  src("metawj", "metawj/config.yaml"));
check("metawj auth_str 下划线", r.nodes.length === 1 && r.nodes[0].authStr === "fake-auth", JSON.stringify(r.dropped));

r = parseContent(JSON.stringify({ outbounds: [
  { type: "hysteria", tag: "hy1", server: "203.0.113.38", server_port: 443, auth_str: "fake-auth",
    up_mbps: 50, down_mbps: 100, tls: { enabled: true, insecure: true, server_name: "cdn.example.net", alpn: ["h3"] } },
  { type: "direct", tag: "direct" },
]}), src("singbox-root", "singbox/config.json"));
check("singbox 根版 auth_str", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).includes("auth=fake-auth"), JSON.stringify(r.dropped));

console.log(`\nALL ${passed} CHECKS PASSED`);
