// 合成样本测试：全部假凭据
import assert from "node:assert";
const { __test } = await import("../src/index.js");
const { parseContent, renderShareLink, renderClashYaml, assignNames } = __test;
const src = (id, path) => ({ id, path });
let passed = 0;
function check(name, cond, extra = "") {
  assert.ok(cond, `${name} FAILED ${extra}`);
  passed++;
  console.log("ok -", name);
}

// 1. singbox hysteria v1：password 是 auth（旧代码必坏项）
let r = parseContent(JSON.stringify({ outbounds: [
  { type: "hysteria", tag: "hy1", server: "203.0.113.10", server_port: 443, up_mbps: 50, down_mbps: 100,
    password: "fake-auth", tls: { enabled: true, server_name: "cdn.example.net", insecure: true, alpn: ["h3"] } },
  { type: "direct", tag: "direct" },
]}), src("singbox-1", "x/singbox/1/config.json"));
check("singbox hy1 节点数", r.nodes.length === 1, JSON.stringify(r.dropped));
check("singbox hy1 auth 保留", renderShareLink(assignNames(r.nodes)[0]).includes("auth=fake-auth"), renderShareLink(r.nodes[0]));
check("singbox hy1 peer/insecure", renderShareLink(r.nodes[0]).includes("peer=cdn.example.net") && renderShareLink(r.nodes[0]).includes("insecure=1"));

// 2. clash hysteria v1：auth-str + skip-cert-verify=false 不应强制 insecure
r = parseContent(`
proxies:
  - name: hy1-clash
    type: hysteria
    server: 203.0.113.11
    port: 8443
    auth-str: fake-auth2
    sni: cdn.example.net
    skip-cert-verify: false
    alpn: [h3]
    protocol: udp
    up: 50
    down: 100
`, src("clash-1", "x/clash.meta2/1/config.yaml"));
check("clash hy1 解析", r.nodes.length === 1 && r.format.includes("clash"), r.format);
check("clash hy1 不强制 insecure", !renderShareLink(assignNames(r.nodes)[0]).includes("insecure=1"), renderShareLink(r.nodes[0]));
check("clash hy1 protocol=udp", renderShareLink(r.nodes[0]).includes("protocol=udp"));

// 3. hysteria2 原生：sni/bandwidth/insecure=false
r = parseContent(JSON.stringify({
  server: "203.0.113.12:443", auth: "fake-hy2",
  bandwidth: { up: "100 mbps", down: "200 mbps" },
  tls: { sni: "cdn.example.net", insecure: false },
  quic: {}, socks5: { listen: "127.0.0.1:1080" }, transport: { udp: { hopInterval: "30s" } },
}), src("hy2-1", "x/hysteria2/1/config.json"));
check("hy2 native 解析", r.nodes.length === 1 && r.format === "hysteria2-native", r.format);
const hy2link = renderShareLink(assignNames(r.nodes)[0]);
check("hy2 sni 保留且不强制 insecure", hy2link.includes("sni=cdn.example.net") && !hy2link.includes("insecure=1"), hy2link);
check("hy2 clash 带宽", renderClashYaml(r.nodes, Date.now()).includes('up: "100"'));

// 4. xray vless xhttp+reality+encryption：mode 保留
r = parseContent(JSON.stringify({ outbounds: [
  { protocol: "vless", settings: { vnext: [{ address: "203.0.113.13", port: 443,
    users: [{ id: "11111111-2222-3333-4444-555555555555", encryption: "mlkem768x25519plus.native.0rtt.FAKEKEY", flow: "" }] }] },
    streamSettings: { network: "xhttp", security: "reality",
      realitySettings: { serverName: "www.example.net", fingerprint: "chrome", publicKey: "FAKEPBK", shortId: "abcd" },
      xhttpSettings: { path: "/xh", mode: "stream-one" } } },
  { protocol: "freedom", tag: "direct" },
]}), src("xray-1", "x/xray/1/config.json"));
check("xray vless 解析", r.nodes.length === 1, JSON.stringify(r.dropped));
const vlink = renderShareLink(assignNames(r.nodes)[0]);
check("vless xhttp mode/path/pbk", vlink.includes("type=xhttp") && vlink.includes("mode=stream-one") && vlink.includes("path=%2Fxh") && vlink.includes("pbk=FAKEPBK"), vlink);
check("vless encryption 原样", vlink.includes("encryption=mlkem768x25519plus.native.0rtt.FAKEKEY"), vlink);
const vyaml = renderClashYaml(r.nodes, Date.now());
check("clash xhttp-opts", vyaml.includes("xhttp-opts:") && vyaml.includes("mode: stream-one") && vyaml.includes("reality-opts:"), vyaml);

// 5. juicity / shadowquic 原生（旧代码 return []）
r = parseContent(JSON.stringify({ listen: ":1080", server: "203.0.113.14:443",
  uuid: "11111111-2222-3333-4444-555555555555", password: "fake", sni: "cdn.example.net",
  allow_insecure: true, congestion_control: "bbr", log_level: "info" }),
  src("juicity-1", "x/juicity/1/config.json"));
check("juicity 解析+链接", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).startsWith("juicity://"), r.format);
r = parseContent(`
inbound:
  type: socks
  bind-addr: 127.0.0.1:1080
outbound:
  type: shadowquic
  addr: 203.0.113.15:443
  username: fakeuser
  password: fakepass
  server-name: cdn.example.net
  alpn: [h3]
  initial-mtu: 1300
  congestion-control: bbr
  zero-rtt: true
  over-stream: false
log-level: info
`, src("shadowquic-1", "x/shadowquic/1/client.yaml"));
check("shadowquic 解析+链接", r.nodes.length === 1 && renderShareLink(assignNames(r.nodes)[0]).startsWith("shadowquic://fakeuser:fakepass@203.0.113.15:443"), r.format);
check("shadowquic 不进 clash yaml", !renderClashYaml(r.nodes, Date.now()).includes("type: shadowquic"));

// 6. 校验：缺字段丢弃、坏 server 丢弃、单坏节点不拖垮整源
r = parseContent(JSON.stringify({ outbounds: [
  { type: "vless", server: "203.0.113.16", server_port: 443 },
  { type: "trojan", server: 12345, server_port: 443, password: "fake" },
  { type: "trojan", server: "203.0.113.17", server_port: 443, password: "fake",
    tls: { enabled: true, server_name: "cdn.example.net" }, transport: { type: "ws", path: "/tj", headers: { Host: "cdn.example.net" } } },
]}), src("mixed", "x/singbox/9/config.json"));
check("坏节点隔离", r.nodes.length === 1 && r.dropped.length === 2, JSON.stringify(r.dropped));
check("trojan ws 传输", renderShareLink(assignNames(r.nodes)[0]).includes("type=ws"), renderShareLink(r.nodes[0]));

// 7. VMess singbox：cipher/net/host
r = parseContent(JSON.stringify({ outbounds: [
  { type: "vmess", server: "203.0.113.18", server_port: 443, uuid: "11111111-2222-3333-4444-555555555555",
    security: "aes-128-gcm", alter_id: 0, tls: { enabled: true, server_name: "cdn.example.net" },
    transport: { type: "ws", path: "/ws", headers: { Host: "cdn.example.net" } } },
]}), src("vmess", "x/singbox/8/config.json"));
const vmJson = JSON.parse(Buffer.from(renderShareLink(assignNames(r.nodes)[0]).slice(8), "base64").toString());
check("vmess scy/net/host", vmJson.scy === "aes-128-gcm" && vmJson.net === "ws" && vmJson.host === "cdn.example.net", JSON.stringify(vmJson));

// 8. SS base64url + 2022
r = parseContent(`
proxies:
  - {name: ss1, type: ss, server: 203.0.113.19, port: 8388, cipher: aes-256-gcm, password: "p~w?x>y<z"}
  - {name: ss2, type: ss, server: 203.0.113.20, port: 8388, cipher: 2022-blake3-aes-256-gcm, password: "FAKEBASE64KEYAAAAAAAAAAAAAAAAAAAAAAAAAAA="}
`, src("ss", "x/clash.meta2/9/config.yaml"));
assignNames(r.nodes);
check("ss 链接无裸 / 在 userinfo", !renderShareLink(r.nodes[0]).slice(5).split("@")[0].includes("/"), renderShareLink(r.nodes[0]));
check("ss2022 明文 userinfo", renderShareLink(r.nodes[1]).startsWith("ss://2022-blake3-aes-256-gcm:"), renderShareLink(r.nodes[1]));

// 9. HY2 端口跳跃 + IPv6
r = parseContent(`
proxies:
  - {name: hy2hop, type: hysteria2, server: 203.0.113.21, ports: "20000-30000", password: fake, sni: cdn.example.net}
  - {name: v6, type: vless, server: "2001:db8::1", port: 443, uuid: 11111111-2222-3333-4444-555555555555, tls: true, servername: cdn.example.net}
`, src("hop", "x/clash.meta2/8/config.yaml"));
assignNames(r.nodes);
check("hy2 跳跃端口 mport", renderShareLink(r.nodes[0]).includes("mport=20000-30000"), renderShareLink(r.nodes[0]));
check("IPv6 方括号", renderShareLink(r.nodes[1]).includes("@[2001:db8::1]:443"), renderShareLink(r.nodes[1]));

// 10. 明文/Markdown/Base64url 链接源 + CRLF
const md = "- 节点: vless://11111111-2222-3333-4444-555555555555@203.0.113.22:443?security=tls&sni=cdn.example.net#n\r\n`trojan://fake@203.0.113.23:443?sni=cdn.example.net#m`\r\n";
r = parseContent(md, src("md", "x/links.md"));
check("markdown 内嵌链接", r.nodes.length === 2, JSON.stringify(r.dropped));
const b64url = Buffer.from("vless://11111111-2222-3333-4444-555555555555@203.0.113.22:443?security=tls#n\n").toString("base64url");
r = parseContent(b64url, src("b64", "x/sub.txt"));
check("base64url 无填充订阅", r.nodes.length === 1, r.format);

// 11. Clash YAML 全量渲染可被 YAML 解析且组引用完整
const all = [];
for (const [text, s] of [
  [JSON.stringify({ server: "203.0.113.12:443", auth: "fake", tls: { sni: "cdn.example.net", insecure: true } }), src("hy2-1", "x/hysteria2/1/config.json")],
  [JSON.stringify({ listen: ":1080", server: "203.0.113.14:443", uuid: "11111111-2222-3333-4444-555555555555", password: "fake", sni: "cdn.example.net", allow_insecure: true, congestion_control: "bbr" }), src("juicity-1", "x/juicity/1/config.json")],
]) all.push(...parseContent(text, s).nodes);
assignNames(all);
const yamlText = renderClashYaml(all, Date.now());
check("clash yaml 含组与规则", yamlText.includes("proxy-groups:") && yamlText.includes("MATCH,节点选择") && yamlText.includes("自动选择"), yamlText.slice(0, 200));

console.log(`\nALL ${passed} CHECKS PASSED`);
