// 新增上游格式样本：mieru/trojan/ss-core/ss-gui/v2rayN-gui/naive/hy1-native/metawj
import assert from "node:assert";
const { __test } = await import("../src/index.js");
const { parseContent, renderShareLink, renderClashYaml, assignNames, SOURCES } = __test;
const { processSource } = __test;
const src = (id, path) => ({ id, path });
let passed = 0;
const check = (name, cond, extra = "") => { assert.ok(cond, `${name} FAILED ${extra}`); passed++; console.log("ok -", name); };

check("源列表 107 个且 id 唯一", SOURCES.length === 107 && new Set(SOURCES.map((s) => s.id)).size === 107, String(SOURCES.length));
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


r = parseContent(JSON.stringify({
  password: "fakepass", method: "aes-256-cfb", protocol: "auth_aes128_md5", protocol_param: "",
  obfs: "tls1.2_ticket_auth", obfs_param: "", udp: true,
  server_settings: { listen_address: "0.0.0.0", listen_port: 443 },
  client_settings: { server: "203.0.113.39", server_port: 443, listen_address: "127.0.0.1", listen_port: 1080 },
  over_tls_settings: { enable: true, server_domain: "cdn.example.net", path: "/ws", root_cert_file: "" },
}), src("ssrot", "SSROT/config.json"));
check("SSROT 嵌套 ssr", r.nodes.length === 1 && r.nodes[0].protocol === "ssr"
  && renderShareLink(assignNames(r.nodes)[0]).startsWith("ssr://")
  && renderClashYaml(r.nodes, Date.now()).includes("type: ssr"), JSON.stringify(r.dropped));
// Mihomo 不支持的 ssr protocol/obfs（auth_chain_f / tls1.2_ticket_fastauth）不能进 Clash YAML，
// 否则一个坏节点让整个订阅导入失败；/raw 分享链接仍保留
r = parseContent(JSON.stringify({
  password: "fakepass", method: "aes-256-cfb", protocol: "auth_chain_f", protocol_param: "",
  obfs: "tls1.2_ticket_fastauth", obfs_param: "", udp: true,
  client_settings: { server: "203.0.113.40", server_port: 443 },
}), src("ssrot", "SSROT/config.json"));
check("不支持的 ssr 不进 clash yaml", r.nodes.length === 1
  && renderShareLink(assignNames(r.nodes)[0]).startsWith("ssr://")
  && !renderClashYaml(r.nodes, Date.now()).includes("type: ssr"), JSON.stringify(r.dropped));

// SS plugin 名归一化 + plugin_opts 原始字符串转 plugin-opts
r = parseContent(JSON.stringify({ configs: [
  { server: "203.0.113.41", server_port: 8388, password: "fakepass", method: "aes-256-gcm",
    plugin: "v2ray-plugin.exe", plugin_opts: "mode=websocket;host=cdn.example.net;path=/ws;tls=true", remarks: "ss-plugin" },
] }), src("ss-txt", "SS/ssconfig.txt"));
{
  const y = renderClashYaml(assignNames(r.nodes), Date.now());
  check("v2ray-plugin.exe 归一化 + plugin-opts", r.nodes.length === 1
    && y.includes("plugin: v2ray-plugin") && !y.includes(".exe")
    && y.includes("mode: websocket") && y.includes("host: cdn.example.net") && y.includes('path: "/ws"'), y);
}
console.log(`\nALL ${passed} CHECKS PASSED`);

// 根目录源主源失败（无镜像兜底）应报 fetch 错误而不是抛异常
{
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("rate limited", { status: 429 });
  const r2 = await processSource({ id: "clash", path: "clash/config.yaml" });
  globalThis.fetch = origFetch;
  check("根目录源失败不抛异常", r2.ok === false && r2.error === "http-429", JSON.stringify(r2));
}
console.log(`\nALL ${passed} CHECKS PASSED (final)`);
