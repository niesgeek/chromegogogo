// ============================================================
// proxy-sub Worker
// 从 free9999/ipupdate（bannedbook/fanqiang 的 ChromeGo 节点池更新仓库）
// 抓取各槽位配置文件，解析为统一节点模型，输出：
//   /            Base64 分享链接订阅
//   /raw         明文分享链接
//   /clash.yaml  Clash / Mihomo YAML 配置
//   /debug       每源状态（需 ?token= 与 env.DEBUG_TOKEN 一致；未设置则禁用）
//   /update      手动刷新（同上需 token）
// 可选 env：SUB_KV（KV 绑定）、DEBUG_TOKEN、SUB_TOKEN（订阅访问口令，?token=）
// 部署：模块化 Worker（export default），Cron 触发 scheduled 刷新。
// ============================================================

// ---------- 源列表 ----------
// path 为 ipupdate 仓库内相对路径；主源 GitLab raw，失败时自动切镜像。
// kind 决定解析器；slot 仅用于命名与 debug。
const GITLAB_RAW = "https://gitlab.com/free9999/ipupdate/-/raw/master/";
const MIRROR_RAW = "https://www.67867867.xyz/Alvin9999/PAC/refs/heads/master/";

// __SOURCES__（由构建脚本按上游枚举结果注入，勿手改此行）

const FETCH_TIMEOUT_MS = 10000;
const CONCURRENCY = 3;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 缓存超过 6 小时，请求时后台刷新
const BATCH_SIZE = 25; // 单次刷新抓的源数；107 源分 5 批轮转，含镜像兜底也不超免费版 50 子请求

// ---------- 工具 ----------
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v) => (v === undefined || v === null ? "" : String(v).trim());
const num = (v) => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const m = str(v).replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
};
const bool = (v) => v === true || v === 1 || v === "1" || v === "true";
const arr = (v) => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);

function b64encode(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function b64urlEncode(s) {
  return b64encode(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64decodeLoose(s) {
  let t = s.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  const bin = atob(t);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function isBase64Like(s) {
  const t = s.replace(/\s+/g, "");
  return t.length >= 16 && /^[A-Za-z0-9+/=_-]+$/.test(t) && !t.includes("://");
}

// host:port / [ipv6]:port / host:port,port2 / host:20000-30000 解析
function splitHostPort(s) {
  s = str(s);
  if (!s) return { server: "", port: 0, ports: "" };
  let ports = "";
  const comma = s.indexOf(",");
  if (comma >= 0) {
    ports = s.slice(comma + 1).trim();
    s = s.slice(0, comma).trim();
  }
  if (s.startsWith("[")) {
    const end = s.indexOf("]");
    if (end > 0) {
      const server = s.slice(1, end);
      const rest = s.slice(end + 1);
      const port = rest.startsWith(":") ? parseInt(rest.slice(1), 10) || 0 : 0;
      return { server, port, ports };
    }
  }
  const idx = s.lastIndexOf(":");
  if (idx > 0) {
    const tail = s.slice(idx + 1);
    if (/^\d+$/.test(tail)) return { server: s.slice(0, idx), port: parseInt(tail, 10), ports };
    if (/^\d+-\d+$/.test(tail)) return { server: s.slice(0, idx), port: 0, ports: ports ? `${tail},${ports}` : tail };
    // 多个冒号且尾部非端口：裸 IPv6，无端口
    if ((s.match(/:/g) || []).length >= 2) return { server: s, port: 0, ports };
  }
  return { server: s, port: 0, ports };
}
const hostForUri = (server) => (server.includes(":") && !server.startsWith("[") ? `[${server}]` : server);

const BAD_SERVERS = new Set(["", "127.0.0.1", "0.0.0.0", "::1", "localhost", "example.com", "example.org"]);
function validServer(server) {
  if (!server || BAD_SERVERS.has(server.toLowerCase())) return false;
  if (/[\s<>"'`,;|\\]/.test(server)) return false;
  if (/^\d+$/.test(server)) return false; // 纯数字不是主机名（字段类型异常时常见）
  if (!server.includes(".") && !server.includes(":")) return false; // 域名或 IPv6
  return true;
}
function validPort(port, ports) {
  if (port >= 1 && port <= 65535) return true;
  // 只有端口跳跃范围时，取第一个端口作为主端口
  return !!ports;
}
function firstPort(ports) {
  const m = str(ports).match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

// ---------- 节点模型 ----------
function makeNode(protocol, fields, source) {
  const n = Object.assign(
    {
      protocol, name: "", server: "", port: 0, ports: "",
      uuid: "", password: "", username: "", method: "", alterId: 0, cipher: "",
      flow: "", encryption: "", network: "", security: "", sni: "", host: "",
      path: "", serviceName: "", mode: "", alpn: [], fingerprint: "",
      publicKey: "", shortId: "", spiderX: "", skipCertVerify: false,
      up: 0, down: 0, obfs: "", obfsPassword: "", authStr: "", hyProtocol: "",
      congestionControl: "", udpRelayMode: "", plugin: "", pluginOpts: null,
      initialMtu: 0, zeroRtt: false, overStream: false, allowInsecure: false,
      pinnedCertHash: "", udp: true, source: source ? source.id : "",
      clashRaw: null,
    },
    fields
  );
  n.server = str(n.server).replace(/^\[|\]$/g, "");
  n.port = parseInt(n.port, 10) || 0;
  if (!n.port && n.ports) n.port = firstPort(n.ports);
  n.alpn = arr(n.alpn).map(str).filter(Boolean);
  return n;
}

// 返回丢弃原因，null 表示可用
function validateNode(n) {
  if (!validServer(n.server)) return "bad-server";
  if (!validPort(n.port, n.ports)) return "bad-port";
  switch (n.protocol) {
    case "vless":
    case "vmess":
      if (!n.uuid) return "missing-uuid";
      break;
    case "trojan":
    case "hysteria2":
    case "anytls":
    case "naive":
      if (!n.password) return "missing-password";
      break;
    case "hysteria":
      if (!n.authStr && !n.password) return "missing-auth";
      break;
    case "ss":
    case "ssr":
      if (!n.method || !n.password) return "missing-method-or-password";
      break;
    case "tuic":
    case "juicity":
      if (!n.uuid || !n.password) return "missing-uuid-or-password";
      break;
    case "shadowquic":
      if (!n.username || !n.password) return "missing-username-or-password";
      break;
    case "mieru":
      if (!n.username || !n.password) return "missing-username-or-password";
      break;
    case "socks5":
    case "http":
      break;
    default:
      return "unsupported-protocol";
  }
  return null;
}

function nodeKey(n) {
  // 语义去重键：不含名称/来源/带宽等不影响连接的字段
  return [
    n.protocol, n.server.toLowerCase(), n.port, n.ports,
    n.uuid, n.password, n.username, n.method, n.authStr,
    n.flow, n.encryption, n.network || "tcp", n.security, n.sni, n.host,
    n.path, n.serviceName, n.mode, n.publicKey, n.shortId,
    n.obfs, n.obfsPassword, n.plugin,
  ].join("|");
}

// ---------- 解析器：Clash / Mihomo proxies ----------
function parseClashProxy(p, source) {
  if (!isObj(p)) return null;
  const type = str(p.type).toLowerCase();
  const base = {
    name: str(p.name), server: str(p.server), port: p.port,
    ports: str(p.ports), udp: p.udp !== false,
    sni: str(p.sni || p.servername), skipCertVerify: bool(p["skip-cert-verify"]),
    alpn: arr(p.alpn), fingerprint: str(p["client-fingerprint"] || p.fingerprint),
    clashRaw: p,
  };
  const ws = isObj(p["ws-opts"]) ? p["ws-opts"] : {};
  const grpc = isObj(p["grpc-opts"]) ? p["grpc-opts"] : {};
  const xhttp = isObj(p["xhttp-opts"]) ? p["xhttp-opts"] : {};
  const reality = isObj(p["reality-opts"]) ? p["reality-opts"] : {};
  const transport = {
    network: str(p.network),
    host: str((isObj(ws.headers) && (ws.headers.Host || ws.headers.host)) || xhttp.host || p.host),
    path: str(ws.path || xhttp.path || p.path),
    serviceName: str(grpc["grpc-service-name"] || p["service-name"]),
    mode: str(xhttp.mode),
  };
  switch (type) {
    case "vless":
      return makeNode("vless", { ...base, ...transport, uuid: str(p.uuid), flow: str(p.flow),
        encryption: str(p.encryption), security: reality["public-key"] ? "reality" : (bool(p.tls) ? "tls" : ""),
        publicKey: str(reality["public-key"]), shortId: str(reality["short-id"]) }, source);
    case "vmess":
      return makeNode("vmess", { ...base, ...transport, uuid: str(p.uuid), alterId: num(p.alterId),
        cipher: str(p.cipher) || "auto", security: bool(p.tls) ? "tls" : "" }, source);
    case "trojan":
      return makeNode("trojan", { ...base, ...transport, password: str(p.password), security: "tls" }, source);
    case "ss":
    case "shadowsocks":
      return makeNode("ss", { ...base, method: str(p.cipher), password: str(p.password),
        plugin: str(p.plugin), pluginOpts: isObj(p["plugin-opts"]) ? p["plugin-opts"] : null }, source);
    case "ssr":
      return makeNode("ssr", { ...base, method: str(p.cipher), password: str(p.password),
        ssrProtocol: str(p.protocol), ssrProtocolParam: str(p["protocol-param"]),
        obfs: str(p.obfs), obfsParam: str(p["obfs-param"]) }, source);
    case "hysteria":
      return makeNode("hysteria", { ...base, authStr: str(p["auth-str"] || p.auth_str || p.auth),
        password: str(p.password), hyProtocol: str(p.protocol), up: num(p.up), down: num(p.down),
        obfs: str(p.obfs) }, source);
    case "hysteria2":
    case "hy2":
      return makeNode("hysteria2", { ...base, password: str(p.password || p.auth), up: num(p.up), down: num(p.down),
        obfs: str(p.obfs), obfsPassword: str(p["obfs-password"] || p.obfs_password) }, source);
    case "tuic":
      return makeNode("tuic", { ...base, uuid: str(p.uuid), password: str(p.password),
        congestionControl: str(p["congestion-controller"] || p.congestion_control),
        udpRelayMode: str(p["udp-relay-mode"] || p.udp_relay_mode),
        allowInsecure: base.skipCertVerify }, source);
    case "anytls":
      return makeNode("anytls", { ...base, password: str(p.password) }, source);
    case "juicity":
      return makeNode("juicity", { ...base, uuid: str(p.uuid), password: str(p.password),
        congestionControl: str(p["congestion-controller"]), allowInsecure: base.skipCertVerify }, source);
    case "shadowquic":
      return makeNode("shadowquic", { ...base, username: str(p.username), password: str(p.password),
        congestionControl: str(p["congestion-controller"]), zeroRtt: bool(p["zero-rtt"]),
        overStream: bool(p["udp-over-stream"]) }, source);
    case "mieru":
      return makeNode("mieru", { ...base, username: str(p.username), password: str(p.password),
        ports: str(p["port-range"] || p.ports), network: str(p.transport).toLowerCase() }, source);
    case "socks5":
      return makeNode("socks5", { ...base, username: str(p.username), password: str(p.password) }, source);
    case "http":
      return makeNode("http", { ...base, username: str(p.username), password: str(p.password),
        security: bool(p.tls) ? "tls" : "" }, source);
    default:
      return null;
  }
}

// ---------- 解析器：sing-box outbounds ----------
function parseSingboxOutbound(o, source) {
  if (!isObj(o)) return null;
  const type = str(o.type).toLowerCase();
  if (["direct", "block", "dns", "selector", "urltest"].includes(type)) return null;
  const tls = isObj(o.tls) ? o.tls : {};
  const reality = isObj(tls.reality) ? tls.reality : {};
  const utls = isObj(tls.utls) ? tls.utls : {};
  const transport = isObj(o.transport) ? o.transport : {};
  const headers = isObj(transport.headers) ? transport.headers : {};
  const serverPorts = arr(o.server_ports).map(str).filter(Boolean).join(",");
  const base = {
    name: str(o.tag), server: str(o.server), port: o.server_port,
    ports: serverPorts, sni: str(tls.server_name),
    skipCertVerify: bool(tls.insecure), alpn: arr(tls.alpn),
    fingerprint: str(utls.fingerprint),
    network: str(transport.type), path: str(transport.path),
    host: str(headers.Host || headers.host || transport.host),
    serviceName: str(transport.service_name), mode: str(transport.mode),
    security: reality.enabled || reality.public_key ? "reality" : (tls.enabled ? "tls" : ""),
    publicKey: str(reality.public_key), shortId: str(reality.short_id),
  };
  switch (type) {
    case "vless":
      return makeNode("vless", { ...base, uuid: str(o.uuid), flow: str(o.flow), encryption: str(o.encryption) }, source);
    case "vmess":
      return makeNode("vmess", { ...base, uuid: str(o.uuid), alterId: num(o.alter_id),
        cipher: str(o.security) || "auto", security: tls.enabled ? "tls" : "" }, source);
    case "trojan":
      return makeNode("trojan", { ...base, password: str(o.password), security: "tls" }, source);
    case "shadowsocks":
      return makeNode("ss", { ...base, method: str(o.method), password: str(o.password),
        plugin: str(o.plugin), pluginOpts: str(o.plugin_opts) ? { _raw: str(o.plugin_opts) } : null }, source);
    case "hysteria": {
      const obfs = isObj(o.obfs) ? str(o.obfs.password || o.obfs.type) : str(o.obfs);
      return makeNode("hysteria", { ...base, authStr: str(o.auth_str || o.password), password: str(o.password),
        up: num(o.up_mbps), down: num(o.down_mbps), obfs }, source);
    }
    case "hysteria2": {
      const obfsObj = isObj(o.obfs) ? o.obfs : {};
      return makeNode("hysteria2", { ...base, password: str(o.password), up: num(o.up_mbps), down: num(o.down_mbps),
        obfs: str(obfsObj.type || (typeof o.obfs === "string" ? o.obfs : "")),
        obfsPassword: str(obfsObj.password) }, source);
    }
    case "tuic":
      return makeNode("tuic", { ...base, uuid: str(o.uuid), password: str(o.password),
        congestionControl: str(o.congestion_control), udpRelayMode: str(o.udp_relay_mode),
        zeroRtt: bool(o.zero_rtt_handshake), allowInsecure: base.skipCertVerify }, source);
    case "anytls":
      return makeNode("anytls", { ...base, password: str(o.password) }, source);
    case "naive":
      return makeNode("naive", { ...base, username: str(o.username), password: str(o.password), security: "tls" }, source);
    case "shadowquic":
      return makeNode("shadowquic", { ...base, username: str(o.username), password: str(o.password),
        congestionControl: str(o.congestion_control), zeroRtt: bool(o.zero_rtt) }, source);
    case "juicity":
      return makeNode("juicity", { ...base, uuid: str(o.uuid), password: str(o.password),
        congestionControl: str(o.congestion_control), allowInsecure: base.skipCertVerify }, source);
    case "socks":
      return makeNode("socks5", { ...base, username: str(o.username), password: str(o.password) }, source);
    case "http":
      return makeNode("http", { ...base, username: str(o.username), password: str(o.password) }, source);
    default:
      return null;
  }
}

// ---------- 解析器：Xray / V2Ray outbounds ----------
function parseXrayOutbound(o, source) {
  if (!isObj(o)) return null;
  const protocol = str(o.protocol).toLowerCase();
  if (["freedom", "blackhole", "dns", "loopback"].includes(protocol)) return null;
  const settings = isObj(o.settings) ? o.settings : {};
  const ss = isObj(o.streamSettings) ? o.streamSettings : {};
  const reality = isObj(ss.realitySettings) ? ss.realitySettings : {};
  const tlsSettings = isObj(ss.tlsSettings) ? ss.tlsSettings : {};
  const ws = isObj(ss.wsSettings) ? ss.wsSettings : {};
  const grpc = isObj(ss.grpcSettings) ? ss.grpcSettings : {};
  const xhttp = isObj(ss.xhttpSettings) ? ss.xhttpSettings : {};
  const httpupgrade = isObj(ss.httpupgradeSettings) ? ss.httpupgradeSettings : {};
  const wsHeaders = isObj(ws.headers) ? ws.headers : {};
  const security = str(ss.security) === "none" ? "" : str(ss.security);
  const common = {
    name: str(o.tag), network: str(ss.network) === "raw" ? "tcp" : str(ss.network),
    security, sni: str(reality.serverName || tlsSettings.serverName),
    fingerprint: str(reality.fingerprint || tlsSettings.fingerprint),
    publicKey: str(reality.publicKey), shortId: str(reality.shortId), spiderX: str(reality.spiderX),
    skipCertVerify: bool(tlsSettings.allowInsecure), alpn: arr(tlsSettings.alpn),
    host: str(wsHeaders.Host || wsHeaders.host || xhttp.host || httpupgrade.host),
    path: str(ws.path || xhttp.path || httpupgrade.path),
    serviceName: str(grpc.serviceName), mode: str(xhttp.mode),
  };
  if (protocol === "vless" || protocol === "vmess") {
    const vnext = arr(settings.vnext)[0] || {};
    const user = arr(vnext.users)[0] || {};
    return makeNode(protocol, { ...common, server: str(vnext.address), port: vnext.port,
      uuid: str(user.id), flow: str(user.flow), encryption: str(user.encryption),
      alterId: num(user.alterId), cipher: str(user.security) || "auto",
      security: protocol === "vmess" ? (security === "tls" ? "tls" : "") : security }, source);
  }
  if (protocol === "trojan") {
    const srv = arr(settings.servers)[0] || {};
    return makeNode("trojan", { ...common, server: str(srv.address), port: srv.port,
      password: str(srv.password), security: "tls" }, source);
  }
  if (protocol === "shadowsocks") {
    const srv = arr(settings.servers)[0] || {};
    return makeNode("ss", { ...common, server: str(srv.address), port: srv.port,
      method: str(srv.method), password: str(srv.password) }, source);
  }
  if (protocol === "socks" || protocol === "http") {
    const srv = arr(settings.servers)[0] || {};
    const user = arr(srv.users)[0] || {};
    return makeNode(protocol === "socks" ? "socks5" : "http",
      { ...common, server: str(srv.address), port: srv.port, username: str(user.user), password: str(user.pass) }, source);
  }
  if (protocol === "hysteria") {
    // Xray 的 hysteria outbound（仅 v2）：settings.address/port，streamSettings.hysteriaSettings
    const hy = isObj(ss.hysteriaSettings) ? ss.hysteriaSettings : {};
    return makeNode("hysteria2", { ...common, server: str(settings.address), port: settings.port,
      password: str(hy.auth), up: num(hy.up), down: num(hy.down) }, source);
  }
  return null;
}

// ---------- 解析器：单节点原生配置 ----------
function parseHysteria2Native(cfg, source) {
  const hp = splitHostPort(cfg.server);
  const tls = isObj(cfg.tls) ? cfg.tls : {};
  const bw = isObj(cfg.bandwidth) ? cfg.bandwidth : {};
  const obfs = isObj(cfg.obfs) ? cfg.obfs : {};
  return makeNode("hysteria2", {
    server: hp.server, port: hp.port || cfg.port, ports: hp.ports, password: str(cfg.auth),
    sni: str(tls.sni), skipCertVerify: bool(tls.insecure), alpn: arr(tls.alpn),
    up: num(bw.up), down: num(bw.down),
    obfs: str(obfs.type), obfsPassword: str(obfs.password),
    pinnedCertHash: str(tls.pinSHA256 || tls.pin_sha256),
  }, source);
}
function parseHysteria1Native(cfg, source) {
  const hp = splitHostPort(cfg.server);
  return makeNode("hysteria", {
    server: hp.server, port: hp.port || cfg.port, ports: hp.ports,
    authStr: str(cfg.auth_str || cfg.auth), sni: str(cfg.server_name || cfg.peer),
    skipCertVerify: bool(cfg.insecure), alpn: arr(cfg.alpn),
    up: num(cfg.up_mbps || cfg.up), down: num(cfg.down_mbps || cfg.down),
    obfs: str(cfg.obfs), hyProtocol: str(cfg.protocol),
  }, source);
}
function parseJuicityNative(cfg, source) {
  const hp = splitHostPort(cfg.server);
  return makeNode("juicity", {
    server: hp.server, port: hp.port, ports: hp.ports,
    uuid: str(cfg.uuid), password: str(cfg.password), sni: str(cfg.sni),
    congestionControl: str(cfg.congestion_control), allowInsecure: bool(cfg.allow_insecure),
    pinnedCertHash: str(cfg.pinned_certchain_sha256),
  }, source);
}
function parseShadowquicNative(cfg, source) {
  const o = isObj(cfg.outbound) ? cfg.outbound : cfg;
  const hp = splitHostPort(o.addr || o.server);
  return makeNode("shadowquic", {
    server: hp.server, port: hp.port, ports: hp.ports,
    username: str(o.username), password: str(o.password),
    sni: str(o["server-name"] || o.server_name || o.sni), alpn: arr(o.alpn),
    initialMtu: num(o["initial-mtu"] || o.initial_mtu),
    congestionControl: str(o["congestion-control"] || o.congestion_control),
    zeroRtt: bool(o["zero-rtt"] ?? o.zero_rtt), overStream: bool(o["over-stream"] ?? o.over_stream),
  }, source);
}
function parseNaiveNative(cfg, source) {
  // naiveproxy 客户端配置：{"listen":..., "proxy":"https://user:pass@host:port"}
  const proxy = str(cfg.proxy);
  try {
    const u = new URL(proxy);
    return makeNode("naive", {
      server: u.hostname, port: parseInt(u.port, 10) || 443,
      username: decodeURIComponent(u.username), password: decodeURIComponent(u.password),
      security: "tls",
    }, source);
  } catch { return null; }
}
function parseMieruNative(cfg, source) {
  const profile = arr(cfg.profiles)[0] || {};
  const server = arr(profile.servers)[0] || {};
  const binding = arr(server.portBindings || profile.portBindings || cfg.portBindings)[0] || {};
  const user = isObj(profile.user) ? profile.user : {};
  return makeNode("mieru", {
    server: str(server.ipAddress || server.domainName || cfg.ipAddress || cfg.domainName),
    port: binding.port, ports: str(binding.portRange),
    username: str(user.name || cfg.username), password: str(user.password || cfg.password),
    network: str(binding.protocol).toLowerCase(),
  }, source);
}
function parseTrojanNative(cfg, source) {
  const ssl = isObj(cfg.ssl) ? cfg.ssl : {};
  const ws = isObj(cfg.websocket) ? cfg.websocket : {};
  return makeNode("trojan", {
    server: str(cfg.remote_addr), port: cfg.remote_port,
    password: str(arr(cfg.password)[0]), security: "tls",
    sni: str(ssl.sni), alpn: arr(ssl.alpn), skipCertVerify: ssl.verify === false,
    network: ws.enabled ? "ws" : "tcp", path: str(ws.path),
  }, source);
}
function parseSsCore(cfg, source) {
  return makeNode("ss", {
    server: str(cfg.server), port: cfg.server_port, method: str(cfg.method),
    password: str(cfg.password), plugin: str(cfg.plugin),
    pluginOpts: str(cfg.plugin_opts) ? { _raw: str(cfg.plugin_opts) } : null,
  }, source);
}
function parseSsrot(cfg, source) {
  // SSR-over-TLS 嵌套格式：server/port 在 client_settings，over_tls_settings 无标准链接等价物，尽力保留为 ssr
  const c = isObj(cfg.client_settings) ? cfg.client_settings : {};
  return makeNode("ssr", {
    server: str(c.server), port: c.server_port, method: str(cfg.method),
    password: str(cfg.password), ssrProtocol: str(cfg.protocol),
    ssrProtocolParam: str(cfg.protocol_param), obfs: str(cfg.obfs), obfsParam: str(cfg.obfs_param),
  }, source);
}
function parseSsGuiConfig(c, source) {
  return makeNode("ss", {
    name: str(c.remarks), server: str(c.server), port: c.server_port,
    method: str(c.method), password: str(c.password), plugin: str(c.plugin),
    pluginOpts: str(c.plugin_opts) ? { _raw: str(c.plugin_opts) } : null,
  }, source);
}
function parseV2rayNGuiItem(v, source) {
  // v2rayN guiNConfig 的 vmess 数组元素（也可能装 vless/trojan，靠 configType 区分）
  const ct = num(v.configType);
  const protocol = ct === 5 ? "vless" : ct === 6 ? "trojan" : ct === 3 ? "ss" : "vmess";
  const security = str(v.streamSecurity);
  return makeNode(protocol, {
    name: str(v.remarks), server: str(v.address), port: v.port,
    uuid: str(v.id), alterId: num(v.alterId), cipher: str(v.security) || "auto",
    method: str(v.security), password: str(v.id),
    flow: str(v.flow), encryption: str(v.encryption),
    network: str(v.network) || "tcp", host: str(v.requestHost), path: str(v.path),
    serviceName: str(v.path), security: security === "reality" ? "reality" : security === "tls" ? "tls" : "",
    sni: str(v.sni), alpn: arr(str(v.alpn).split(",").filter(Boolean)),
    fingerprint: str(v.fingerprint), publicKey: str(v.publicKey), shortId: str(v.shortId),
    spiderX: str(v.spiderX), skipCertVerify: bool(v.allowInsecure),
  }, source);
}
// ---------- 分享链接 -> 节点（用于明文/Base64 订阅源） ----------
const LINK_SCHEMES = ["vless", "vmess", "trojan", "ss", "ssr", "hysteria", "hysteria2", "hy2", "tuic", "juicity", "shadowquic", "sq", "anytls", "naive+https", "mierus", "socks5", "socks"];
function extractLinks(text) {
  const re = new RegExp(`(?:${LINK_SCHEMES.map((s) => s.replace("+", "\\+")).join("|")})://[^\\s"'<>\\]]+`, "gi");
  return (text.match(re) || []).map((l) => l.replace(/[),.;]+$/, ""));
}
function parseShareLink(link, source) {
  try {
    const scheme = link.slice(0, link.indexOf("://")).toLowerCase();
    if (scheme === "vmess") {
      const j = JSON.parse(b64decodeLoose(link.slice(8).split("#")[0]));
      return makeNode("vmess", { name: str(j.ps), server: str(j.add), port: j.port, uuid: str(j.id),
        alterId: num(j.aid), cipher: str(j.scy) || "auto", network: str(j.net) || "tcp",
        host: str(j.host), path: str(j.path), serviceName: str(j.path),
        security: str(j.tls) === "tls" ? "tls" : "", sni: str(j.sni), alpn: arr(str(j.alpn).split(",")),
        fingerprint: str(j.fp) }, source);
    }
    if (scheme === "ssr") {
      const raw = b64decodeLoose(link.slice(6).split("#")[0]);
      const [main, query = ""] = raw.split("/?");
      const parts = main.split(":");
      const q = new URLSearchParams(query);
      return makeNode("ssr", { server: parts[0], port: parts[1], ssrProtocol: parts[2] || "origin",
        method: parts[3], obfs: parts[4] || "plain", password: b64decodeLoose(parts[5] || ""),
        obfsParam: b64decodeLoose(q.get("obfsparam") || ""), ssrProtocolParam: b64decodeLoose(q.get("protoparam") || ""),
        name: b64decodeLoose(q.get("remarks") || "") }, source);
    }
    if (scheme === "naive+https") {
      const u = new URL(link.slice(6));
      return makeNode("naive", { server: u.hostname, port: parseInt(u.port, 10) || 443,
        username: decodeURIComponent(u.username), password: decodeURIComponent(u.password),
        name: decodeURIComponent(u.hash.slice(1)), security: "tls" }, source);
    }
    const u = new URL(link);
    const q = u.searchParams;
    const base = {
      name: decodeURIComponent(u.hash.slice(1)), server: u.hostname,
      port: parseInt(u.port, 10) || 0, sni: str(q.get("sni") || q.get("peer")),
      alpn: arr(str(q.get("alpn")).split(",").filter(Boolean)),
      fingerprint: str(q.get("fp")), skipCertVerify: q.get("insecure") === "1" || q.get("allowInsecure") === "1" || q.get("allow_insecure") === "1",
    };
    const user = decodeURIComponent(u.username || "");
    const pass = decodeURIComponent(u.password || "");
    switch (scheme) {
      case "vless":
        return makeNode("vless", { ...base, uuid: user, encryption: str(q.get("encryption")) || "none",
          flow: str(q.get("flow")), security: str(q.get("security")), network: str(q.get("type")) || "tcp",
          host: str(q.get("host")), path: str(q.get("path")), serviceName: str(q.get("serviceName") || q.get("path")),
          mode: str(q.get("mode")), publicKey: str(q.get("pbk")), shortId: str(q.get("sid")),
          spiderX: str(q.get("spx")) }, source);
      case "trojan":
        return makeNode("trojan", { ...base, password: user, security: "tls",
          network: str(q.get("type")) || "tcp", host: str(q.get("host")), path: str(q.get("path")),
          serviceName: str(q.get("serviceName") || q.get("path")) }, source);
      case "ss": {
        let method = "", password = "";
        if (pass) { method = user; password = pass; }
        else {
          const decoded = b64decodeLoose(user);
          const i = decoded.indexOf(":");
          method = decoded.slice(0, i); password = decoded.slice(i + 1);
        }
        return makeNode("ss", { ...base, method, password, plugin: str(q.get("plugin")) }, source);
      }
      case "hysteria":
        return makeNode("hysteria", { ...base, authStr: str(q.get("auth")), up: num(q.get("upmbps")),
          down: num(q.get("downmbps")), obfs: str(q.get("obfsParam")), hyProtocol: str(q.get("protocol")) }, source);
      case "hysteria2":
      case "hy2":
        return makeNode("hysteria2", { ...base, password: user, ports: str(q.get("mport") || q.get("ports")),
          obfs: str(q.get("obfs")), obfsPassword: str(q.get("obfs-password")),
          up: num(q.get("upmbps") || q.get("up")), down: num(q.get("downmbps") || q.get("down")),
          pinnedCertHash: str(q.get("pinSHA256")) }, source);
      case "tuic":
        return makeNode("tuic", { ...base, uuid: user, password: pass,
          congestionControl: str(q.get("congestion_control")), udpRelayMode: str(q.get("udp_relay_mode")),
          allowInsecure: base.skipCertVerify }, source);
      case "juicity":
        return makeNode("juicity", { ...base, uuid: user, password: pass,
          congestionControl: str(q.get("congestion_control")), allowInsecure: base.skipCertVerify,
          pinnedCertHash: str(q.get("pinned_certchain_sha256")) }, source);
      case "shadowquic":
      case "sq":
        return makeNode("shadowquic", { ...base, username: user, password: pass,
          congestionControl: str(q.get("congestion_control")), initialMtu: num(q.get("initial_mtu")),
          zeroRtt: q.get("zero_rtt") === "1", overStream: q.get("over_stream") === "1" }, source);
      case "anytls":
        return makeNode("anytls", { ...base, password: user }, source);
      case "socks5":
      case "socks":
        return makeNode("socks5", { ...base, username: user, password: pass }, source);
      default:
        return null;
    }
  } catch { return null; }
}

// ---------- 内容分发 ----------
function yamlLoad(text) {
  const lib = typeof js_yaml_default !== "undefined" ? js_yaml_default : null;
  if (!lib) throw new Error("yaml parser unavailable");
  return lib.load(text);
}
function stripJsonComments(text) {
  return text.replace(/\\"|"(?:\\"|[^"])*"|(\/\/.*|\/\*[\s\S]*?\*\/)/g, (m, g) => (g ? "" : m));
}

// 返回 {nodes, dropped:[reason...], format}
function parseContent(text, source) {
  const dropped = [];
  const collect = (list) => {
    const nodes = [];
    for (const n of list) {
      if (!n) { dropped.push("unparsed"); continue; }
      const reason = validateNode(n);
      if (reason) dropped.push(reason);
      else nodes.push(n);
    }
    return nodes;
  };
  const trimmed = text.trim();
  if (!trimmed) return { nodes: [], dropped: ["empty"], format: "empty" };
  if (/^<!doctype html|^<html/i.test(trimmed)) return { nodes: [], dropped: ["html-error-page"], format: "html" };

  // 1) JSON / JSONC
  let obj = null, format = "";
  try { obj = JSON.parse(stripJsonComments(trimmed)); format = "json"; } catch {}
  // 2) YAML（JSON 解析失败时；clash/shadowquic 配置）
  if (!obj && (/\.ya?ml($|\?)/.test(source.path) || /^[\w-]+\s*:/m.test(trimmed))) {
    try { const y = yamlLoad(trimmed); if (isObj(y) || Array.isArray(y)) { obj = y; format = "yaml"; } } catch {}
  }
  if (isObj(obj)) {
    if (Array.isArray(obj.proxies)) return { nodes: collect(obj.proxies.map((p) => parseClashProxy(p, source))), dropped, format: format + ":clash" };
    if (Array.isArray(obj.outbounds)) {
      const isXray = obj.outbounds.some((o) => isObj(o) && o.protocol);
      const list = obj.outbounds.map((o) => (isXray ? parseXrayOutbound(o, source) : parseSingboxOutbound(o, source)));
      return { nodes: collect(list), dropped, format: format + (isXray ? ":xray" : ":singbox") };
    }
    if (obj.server && obj.auth && (obj.tls || obj.bandwidth || obj.quic)) return { nodes: collect([parseHysteria2Native(obj, source)]), dropped, format: "hysteria2-native" };
    if (obj.server && (obj.auth_str || obj.auth) && (obj.up_mbps !== undefined || obj.protocol)) return { nodes: collect([parseHysteria1Native(obj, source)]), dropped, format: "hysteria1-native" };
    if (obj.server && obj.uuid && obj.password) return { nodes: collect([parseJuicityNative(obj, source)]), dropped, format: "juicity-native" };
    if (isObj(obj.outbound) && str(obj.outbound.type).includes("shadowquic")) return { nodes: collect([parseShadowquicNative(obj, source)]), dropped, format: "shadowquic-native" };
    if (obj.proxy && /^https?:\/\//.test(str(obj.proxy))) return { nodes: collect([parseNaiveNative(obj, source)]), dropped, format: "naive-native" };
    if (Array.isArray(obj.profiles) && (obj.ipAddress || obj.domainName)) return { nodes: collect([parseMieruNative(obj, source)]), dropped, format: "mieru-native" };
    if (Array.isArray(obj.profiles)) return { nodes: collect([parseMieruNative(obj, source)]), dropped, format: "mieru-native" };
    if (obj.remote_addr && obj.remote_port) return { nodes: collect([parseTrojanNative(obj, source)]), dropped, format: "trojan-native" };
    if (Array.isArray(obj.configs)) return { nodes: collect(obj.configs.map((c) => parseSsGuiConfig(c, source))), dropped, format: "ss-gui" };
    if (Array.isArray(obj.vmess)) return { nodes: collect(obj.vmess.map((v) => parseV2rayNGuiItem(v, source))), dropped, format: "v2rayn-gui" };
    if (isObj(obj.client_settings) && obj.method) return { nodes: collect([parseSsrot(obj, source)]), dropped, format: "ssrot" };
    if (obj.server && obj.server_port && obj.method) return { nodes: collect([parseSsCore(obj, source)]), dropped, format: "ss-core" };
    if (obj.server && obj.auth) return { nodes: collect([parseHysteria2Native(obj, source)]), dropped, format: "hysteria2-native?" };
  }
  if (Array.isArray(obj)) {
    // 顶层数组：可能是 proxies 或 outbounds 列表
    const list = obj.map((o) => parseClashProxy(o, source) || parseSingboxOutbound(o, source) || parseXrayOutbound(o, source));
    return { nodes: collect(list), dropped, format: format + ":array" };
  }
  // 3) 明文链接 / Markdown 内嵌链接
  let links = extractLinks(trimmed);
  if (links.length) return { nodes: collect(links.map((l) => parseShareLink(l, source))), dropped, format: "links" };
  // 4) Base64 订阅（标准/url-safe/无填充）
  if (isBase64Like(trimmed)) {
    try {
      const decoded = b64decodeLoose(trimmed);
      if (decoded.trim().startsWith("{")) {
        const inner = parseContent(decoded, source);
        if (inner.nodes.length) return { ...inner, format: "base64-" + inner.format };
      }
      links = extractLinks(decoded);
      if (links.length) return { nodes: collect(links.map((l) => parseShareLink(l, source))), dropped, format: "base64-links" };
    } catch {}
  }
  return { nodes: [], dropped: ["unrecognized-format"], format: "unknown" };
}

// ---------- 命名 ----------
function assignNames(nodes) {
  const counters = {};
  const used = new Set();
  for (const n of nodes) {
    counters[n.protocol] = (counters[n.protocol] || 0) + 1;
    let name = `[${n.protocol}] ${n.source || "node"}-${counters[n.protocol]}`;
    if (used.has(name)) name += `-${n.port}`;
    used.add(name);
    n.name = name;
  }
  return nodes;
}

// ---------- 分享链接渲染 ----------
function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === "" || v === null || v === undefined || v === 0 || v === false) continue;
    p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}
function renderShareLink(n) {
  const host = hostForUri(n.server);
  const frag = `#${encodeURIComponent(n.name)}`;
  const alpn = n.alpn.join(",");
  switch (n.protocol) {
    case "vless":
      return `vless://${encodeURIComponent(n.uuid)}@${host}:${n.port}` + qs({
        encryption: n.encryption || "none", flow: n.flow, security: n.security || "none",
        sni: n.sni, fp: n.fingerprint, pbk: n.publicKey, sid: n.shortId, spx: n.spiderX,
        type: n.network || "tcp", host: n.host, path: n.path,
        serviceName: n.network === "grpc" ? n.serviceName : "", mode: n.network === "xhttp" ? n.mode : "",
        alpn, allowInsecure: n.skipCertVerify ? 1 : "",
      }) + frag;
    case "vmess": {
      const j = { v: "2", ps: n.name, add: n.server, port: n.port, id: n.uuid, aid: n.alterId || 0,
        scy: n.cipher || "auto", net: n.network || "tcp", type: "none", host: n.host,
        path: n.network === "grpc" ? n.serviceName : (n.path || "/"),
        tls: n.security === "tls" ? "tls" : "", sni: n.sni, alpn, fp: n.fingerprint };
      return `vmess://${b64encode(JSON.stringify(j))}`;
    }
    case "trojan":
      return `trojan://${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        security: "tls", sni: n.sni, fp: n.fingerprint, alpn,
        type: n.network || "tcp", host: n.host, path: n.path,
        serviceName: n.network === "grpc" ? n.serviceName : "",
        allowInsecure: n.skipCertVerify ? 1 : "",
      }) + frag;
    case "ss": {
      const plugin = n.plugin
        ? n.plugin + (n.pluginOpts && n.pluginOpts._raw ? `;${n.pluginOpts._raw}`
          : n.pluginOpts ? ";" + Object.entries(n.pluginOpts).map(([k, v]) => `${k}=${v}`).join(";") : "")
        : "";
      if (n.method.startsWith("2022-")) {
        return `ss://${encodeURIComponent(n.method)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({ plugin }) + frag;
      }
      return `ss://${b64urlEncode(`${n.method}:${n.password}`)}@${host}:${n.port}` + qs({ plugin }) + frag;
    }
    case "ssr": {
      const main = `${n.server}:${n.port}:${n.ssrProtocol || "origin"}:${n.method}:${n.obfs || "plain"}:${b64urlEncode(n.password)}`;
      const params = new URLSearchParams();
      if (n.obfsParam) params.set("obfsparam", b64urlEncode(n.obfsParam));
      if (n.ssrProtocolParam) params.set("protoparam", b64urlEncode(n.ssrProtocolParam));
      if (n.name) params.set("remarks", b64urlEncode(n.name));
      const q = params.toString();
      return `ssr://${b64urlEncode(main + (q ? "/?" + q : ""))}`;
    }
    case "hysteria":
      return `hysteria://${host}:${n.port}` + qs({
        protocol: n.hyProtocol && n.hyProtocol !== "hysteria" ? n.hyProtocol : "",
        auth: n.authStr || n.password, peer: n.sni, insecure: n.skipCertVerify ? 1 : "",
        upmbps: n.up || "", downmbps: n.down || "", alpn, obfsParam: n.obfs,
      }) + frag;
    case "hysteria2":
      return `hy2://${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        sni: n.sni, insecure: n.skipCertVerify ? 1 : "", obfs: n.obfs,
        "obfs-password": n.obfsPassword, mport: n.ports, pinSHA256: n.pinnedCertHash,
      }) + frag;
    case "tuic":
      return `tuic://${encodeURIComponent(n.uuid)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        congestion_control: n.congestionControl, udp_relay_mode: n.udpRelayMode,
        sni: n.sni, alpn, allow_insecure: n.allowInsecure || n.skipCertVerify ? 1 : "",
      }) + frag;
    case "juicity":
      return `juicity://${encodeURIComponent(n.uuid)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        congestion_control: n.congestionControl || "bbr", sni: n.sni,
        allow_insecure: n.allowInsecure ? 1 : 0, pinned_certchain_sha256: n.pinnedCertHash,
      }) + frag;
    case "shadowquic":
      return `shadowquic://${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        sni: n.sni, alpn: alpn || "h3", initial_mtu: n.initialMtu || "",
        congestion_control: n.congestionControl, zero_rtt: n.zeroRtt ? 1 : 0,
        over_stream: n.overStream ? 1 : 0,
      }) + frag;
    case "anytls":
      return `anytls://${encodeURIComponent(n.password)}@${host}:${n.port}` + qs({
        sni: n.sni, insecure: n.skipCertVerify ? 1 : "", alpn, fp: n.fingerprint,
      }) + frag;
    case "naive":
      return `naive+https://${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@${host}:${n.port}${frag}`;
    case "mieru": {
      const userinfo = b64urlEncode(JSON.stringify({ username: n.username, password: n.password }));
      return `mierus://${userinfo}@${host}` + qs({ port: n.port, protocol: (n.network || "tcp").toUpperCase() }) + frag;
    }
    case "socks5":
      return `socks5://${n.username ? `${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@` : ""}${host}:${n.port}${frag}`;
    case "http":
      return `${n.security === "tls" ? "https" : "http"}://${n.username ? `${encodeURIComponent(n.username)}:${encodeURIComponent(n.password)}@` : ""}${host}:${n.port}${frag}`;
    default:
      return "";
  }
}

// ---------- Clash / Mihomo YAML 渲染 ----------
// Mihomo 初始化时会拒绝不支持的 ssr protocol/obfs/cipher，一个坏节点会让整个订阅导入失败，
// 所以这类节点只保留在 /raw 分享链接里，不进 Clash YAML。
const MIHOMO_SSR_PROTOCOLS = new Set(["origin", "auth_sha1_v4", "auth_aes128_md5", "auth_aes128_sha1", "auth_chain_a", "auth_chain_b"]);
const MIHOMO_SSR_OBFS = new Set(["plain", "http_simple", "http_post", "random_head", "tls1.2_ticket_auth"]);
const MIHOMO_SSR_CIPHERS = new Set(["none", "rc4", "rc4-md5",
  "aes-128-cfb", "aes-192-cfb", "aes-256-cfb", "aes-128-ctr", "aes-192-ctr", "aes-256-ctr",
  "camellia-128-cfb", "camellia-192-cfb", "camellia-256-cfb",
  "bf-cfb", "cast5-cfb", "des-cfb", "idea-cfb", "rc2-cfb", "seed-cfb",
  "salsa20", "chacha20", "chacha20-ietf"]);
function ssrClashCompatible(protocol, obfs, cipher) {
  const proto = str(protocol || "origin").toLowerCase().replace(/_compatible$/, "");
  const ob = str(obfs || "plain").toLowerCase().replace(/_compatible$/, "");
  return MIHOMO_SSR_PROTOCOLS.has(proto) && MIHOMO_SSR_OBFS.has(ob)
    && MIHOMO_SSR_CIPHERS.has(str(cipher).toLowerCase());
}
// SS plugin 名归一化：上游 GUI 配置里常见 v2ray-plugin.exe / obfs-local，Mihomo 只认固定名字
const MIHOMO_SS_PLUGINS = new Set(["obfs", "v2ray-plugin", "gost-plugin", "shadow-tls", "restls"]);
function normalizeSsPlugin(plugin) {
  let name = str(plugin).toLowerCase().replace(/\.exe$/, "");
  if (name === "obfs-local" || name === "simple-obfs") name = "obfs";
  return MIHOMO_SS_PLUGINS.has(name) ? name : "";
}
// plugin_opts 原始字符串（k=v;k=v）转 Mihomo plugin-opts
function parsePluginOpts(raw) {
  const opts = {};
  for (const part of str(raw).split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim();
    if (!v) continue;
    if (k === "obfs") opts.mode = v;
    else if (k === "obfs-host" || k === "host") opts.host = v;
    else if (k === "mode" || k === "path") opts[k] = v;
    else if (k === "tls" || k === "mux") opts[k] = v === "true" || v === "1";
  }
  return Object.keys(opts).length ? opts : null;
}
// Mihomo 要求 plugin-opts.mode 必填（v2ray-plugin 缺 mode 直接初始化报错），上游常省略，给默认值
function withPluginMode(plugin, opts) {
  const o = { ...(opts || {}) };
  if (!o.mode) {
    if (plugin === "v2ray-plugin" || plugin === "gost-plugin") o.mode = "websocket";
    else if (plugin === "obfs") o.mode = "http";
  }
  return Object.keys(o).length ? o : null;
}
// Noah 的 Clash Verge Rev 内核不支持 juicity（报 unsupport proxy type），同批加入的
// shadowquic/mieru 大概率也不支持，一并只保留在 /raw，避免逐个报错卡导入
const CLASH_UNSUPPORTED_TYPES = new Set(["juicity", "shadowquic", "mieru"]);
function clashProxy(n) {
  if (CLASH_UNSUPPORTED_TYPES.has(n.protocol)) return null;
  if (n.protocol === "ssr" && !ssrClashCompatible(n.ssrProtocol, n.obfs, n.method)) return null;
  // 来源本身是 clash 配置时原样透传（改名），保真度最高
  if (n.clashRaw) {
    const raw = JSON.parse(JSON.stringify(n.clashRaw));
    raw.name = n.name;
    if (raw.udp === undefined) raw.udp = true;
    if (raw.auth_str !== undefined && raw["auth-str"] === undefined) raw["auth-str"] = raw.auth_str;
    delete raw.auth_str;
    if (str(raw.type).toLowerCase() === "ss" && raw.plugin) {
      const plugin = normalizeSsPlugin(raw.plugin);
      if (!plugin) return null;
      raw.plugin = plugin;
      raw["plugin-opts"] = withPluginMode(plugin, isObj(raw["plugin-opts"]) ? raw["plugin-opts"] : null);
    }
    return raw;
  }
  const p = { name: n.name, type: n.protocol, server: n.server, port: n.port, udp: true };
  if (n.ports) p.ports = n.ports;
  const tlsFields = () => {
    if (n.sni) p.sni = n.sni;
    if (n.skipCertVerify) p["skip-cert-verify"] = true;
    if (n.alpn.length) p.alpn = n.alpn;
    if (n.fingerprint) p["client-fingerprint"] = n.fingerprint;
  };
  const transportFields = () => {
    const net = n.network || "tcp";
    if (net !== "tcp") p.network = net;
    if (net === "ws") p["ws-opts"] = { path: n.path || "/", ...(n.host ? { headers: { Host: n.host } } : {}) };
    if (net === "grpc") p["grpc-opts"] = { "grpc-service-name": n.serviceName || "" };
    if (net === "xhttp") p["xhttp-opts"] = { path: n.path || "/", ...(n.host ? { host: n.host } : {}), ...(n.mode ? { mode: n.mode } : {}) };
    if (net === "httpupgrade") { p.network = "ws"; p["ws-opts"] = { path: n.path || "/", ...(n.host ? { headers: { Host: n.host } } : {}), "v2ray-http-upgrade": true }; }
  };
  switch (n.protocol) {
    case "vless":
      p.uuid = n.uuid;
      if (n.flow) p.flow = n.flow;
      p.encryption = n.encryption && n.encryption !== "none" ? n.encryption : "";
      if (n.security === "tls" || n.security === "reality") p.tls = true;
      if (n.sni) p.servername = n.sni;
      if (n.skipCertVerify) p["skip-cert-verify"] = true;
      if (n.alpn.length) p.alpn = n.alpn;
      if (n.fingerprint) p["client-fingerprint"] = n.fingerprint;
      if (n.publicKey) p["reality-opts"] = { "public-key": n.publicKey, ...(n.shortId ? { "short-id": n.shortId } : {}) };
      transportFields();
      break;
    case "vmess":
      p.uuid = n.uuid; p.alterId = n.alterId || 0; p.cipher = n.cipher || "auto";
      if (n.security === "tls") p.tls = true;
      if (n.sni) p.servername = n.sni;
      if (n.skipCertVerify) p["skip-cert-verify"] = true;
      if (n.alpn.length) p.alpn = n.alpn;
      if (n.fingerprint) p["client-fingerprint"] = n.fingerprint;
      transportFields();
      break;
    case "trojan":
      p.password = n.password; tlsFields(); transportFields();
      break;
    case "ss":
      p.type = "ss"; p.cipher = n.method; p.password = n.password;
      if (n.plugin) {
        const plugin = normalizeSsPlugin(n.plugin);
        if (!plugin) return null; // Mihomo 不认识的 plugin 会让整个订阅导入失败
        p.plugin = plugin;
        const opts = n.pluginOpts && n.pluginOpts._raw ? parsePluginOpts(n.pluginOpts._raw) : n.pluginOpts;
        const withMode = withPluginMode(plugin, opts);
        if (withMode) p["plugin-opts"] = withMode;
      }
      break;
    case "ssr":
      p.type = "ssr"; p.cipher = n.method; p.password = n.password;
      p.protocol = str(n.ssrProtocol || "origin").toLowerCase().replace(/_compatible$/, "");
      if (n.ssrProtocolParam) p["protocol-param"] = n.ssrProtocolParam;
      p.obfs = str(n.obfs || "plain").toLowerCase().replace(/_compatible$/, "");
      if (n.obfsParam) p["obfs-param"] = n.obfsParam;
      break;
    case "hysteria":
      p["auth-str"] = n.authStr || n.password;
      if (n.hyProtocol) p.protocol = n.hyProtocol;
      if (n.up) p.up = String(n.up);
      if (n.down) p.down = String(n.down);
      if (n.obfs) p.obfs = n.obfs;
      tlsFields();
      break;
    case "hysteria2":
      p.password = n.password;
      if (n.up) p.up = String(n.up);
      if (n.down) p.down = String(n.down);
      if (n.obfs) { p.obfs = n.obfs; if (n.obfsPassword) p["obfs-password"] = n.obfsPassword; }
      tlsFields();
      break;
    case "tuic":
      p.uuid = n.uuid; p.password = n.password;
      if (n.congestionControl) p["congestion-controller"] = n.congestionControl;
      if (n.udpRelayMode) p["udp-relay-mode"] = n.udpRelayMode;
      tlsFields();
      break;
    case "anytls":
      p.password = n.password; tlsFields();
      break;
    case "juicity":
      p.uuid = n.uuid; p.password = n.password;
      if (n.congestionControl) p["congestion-controller"] = n.congestionControl;
      tlsFields();
      if (n.allowInsecure) p["skip-cert-verify"] = true;
      break;
    case "shadowquic":
      p.username = n.username; p.password = n.password;
      if (n.congestionControl) p["congestion-controller"] = n.congestionControl;
      if (n.zeroRtt) p["zero-rtt"] = true;
      if (n.overStream) p["udp-over-stream"] = true;
      tlsFields();
      break;
    case "mieru":
      p.username = n.username; p.password = n.password;
      p.transport = (n.network || "tcp").toUpperCase();
      if (n.ports) p["port-range"] = n.ports;
      break;
    case "socks5":
      if (n.username) { p.username = n.username; p.password = n.password; }
      break;
    case "http":
      if (n.username) { p.username = n.username; p.password = n.password; }
      if (n.security === "tls") p.tls = true;
      if (n.sni) p.sni = n.sni;
      break;
    case "naive":
      return null; // Mihomo 不支持 naive，Clash 输出中跳过
    default:
      return null;
  }
  return p;
}

function yamlScalar(v) {
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  const s = String(v);
  if (s === "") return '""';
  if (/^[A-Za-z0-9_][A-Za-z0-9_.\-/]*$/.test(s) && !/^(true|false|null|yes|no|on|off)$/i.test(s) && !/^\d+(\.\d+)?$/.test(s)) return s;
  return JSON.stringify(s);
}
function toYaml(value, indent = 0) {
  const pad = "  ".repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    return value.map((item) => {
      if (isObj(item) || Array.isArray(item)) {
        const inner = toYaml(item, indent + 1);
        return `${pad}- ${inner.trimStart()}`;
      }
      return `${pad}- ${yamlScalar(item)}`;
    }).join("\n");
  }
  if (isObj(value)) {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined && v !== null);
    if (!entries.length) return "{}";
    return entries.map(([k, v]) => {
      if (isObj(v) || Array.isArray(v)) {
        if ((Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length)) return `${pad}${k}: ${Array.isArray(v) ? "[]" : "{}"}`;
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${yamlScalar(v)}`;
    }).join("\n");
  }
  return pad + yamlScalar(value);
}

function renderClashYaml(nodes, updatedAt) {
  const proxies = nodes.map(clashProxy).filter(Boolean);
  const names = proxies.map((p) => p.name);
  const config = {
    "mixed-port": 7890,
    "allow-lan": false,
    mode: "rule",
    "log-level": "info",
    ipv6: true,
    dns: {
      enable: true, ipv6: true, "enhanced-mode": "fake-ip",
      "fake-ip-range": "198.18.0.1/16",
      nameserver: ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"],
      fallback: ["https://dns.google/dns-query", "https://cloudflare-dns.com/dns-query"],
    },
    proxies,
    "proxy-groups": [
      { name: "节点选择", type: "select", proxies: ["自动选择", ...names] },
      { name: "自动选择", type: "url-test", url: "https://www.gstatic.com/generate_204", interval: 300, tolerance: 50, proxies: names },
    ],
    rules: ["GEOIP,CN,DIRECT", "MATCH,节点选择"],
  };
  return `# proxy-sub generated at ${new Date(updatedAt).toISOString()} nodes=${proxies.length}\n` + toYaml(config) + "\n";
}

// ---------- 抓取 ----------
async function fetchText(url) {
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch(url, {
        headers: { "User-Agent": "proxy-sub/2.0 (+cloudflare-worker)", Accept: "text/plain, application/json, */*" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        cf: { cacheTtl: 900, cacheEverything: true },
      });
      if (resp.ok) return { ok: true, text: await resp.text(), status: resp.status };
      lastError = `http-${resp.status}`;
      if (resp.status !== 429 && resp.status < 500) break;
    } catch (e) {
      lastError = e && e.name === "TimeoutError" ? "timeout" : "fetch-error";
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 1200));
  }
  return { ok: false, text: "", status: 0, error: lastError };
}

async function processSource(source) {
  const started = Date.now();
  const primary = await fetchText(GITLAB_RAW + source.path);
  let used = "gitlab";
  let result = primary.ok ? parseContent(primary.text, source) : null;
  // 镜像只同步了 backup/ 树，根目录类别在镜像上必 404，不浪费子请求
  if ((!primary.ok || !result || result.nodes.length === 0) && source.path.startsWith("backup/")) {
    const mirror = await fetchText(MIRROR_RAW + source.path);
    if (mirror.ok) {
      const mirrorResult = parseContent(mirror.text, source);
      if (mirrorResult.nodes.length > 0 || !result) {
        result = mirrorResult;
        used = "mirror";
      }
    } else if (!result) {
      return { source: source.id, ok: false, error: primary.error || mirror.error || "fetch-failed",
        nodes: [], dropped: [], format: "", via: "", ms: Date.now() - started };
    }
  }
  if (!result) {
    return { source: source.id, ok: false, error: primary.error || "fetch-failed",
      nodes: [], dropped: [], format: "", via: "", ms: Date.now() - started };
  }
  return { source: source.id, ok: result.nodes.length > 0, error: result.nodes.length ? "" : "no-valid-nodes",
    nodes: result.nodes, dropped: result.dropped, format: result.format, via: used, ms: Date.now() - started };
}

async function pool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      try { results[i] = await fn(items[i]); }
      catch (e) { results[i] = { source: items[i].id, ok: false, error: String(e && e.message || e), nodes: [], dropped: [], format: "", via: "", ms: 0 }; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// ---------- 缓存与刷新 ----------
// KV 只用一个 key "state"：{updatedAt, batch, sources:{id:{updatedAt,ok,error,format,via,dropped,nodes}}}
// 每次刷新抓一批源（BATCH_SIZE 个），cron 轮转补齐全部；失败源保留旧节点（last-good）。
let memoryState = null; // 无 KV 绑定时的内存兜底（冷启动丢失，靠 cron/请求重抓）
async function loadState(env) {
  const kv = env && env.SUB_KV;
  if (!kv) return memoryState || { updatedAt: 0, batch: 0, sources: {} };
  const v = await kv.get("state", "json").catch(() => null);
  return v && isObj(v.sources) ? v : { updatedAt: 0, batch: 0, sources: {} };
}
async function saveState(env, state) {
  memoryState = state;
  const kv = env && env.SUB_KV;
  if (kv) await kv.put("state", JSON.stringify(state));
}

async function refresh(env, { all = false } = {}) {
  const state = await loadState(env);
  const batches = Math.max(1, Math.ceil(SOURCES.length / BATCH_SIZE));
  const batch = all ? 0 : (Number.isInteger(state.batch) ? state.batch % batches : 0);
  const slice = all ? SOURCES : SOURCES.slice(batch * BATCH_SIZE, (batch + 1) * BATCH_SIZE);
  const results = await pool(slice, CONCURRENCY, processSource);
  const now = Date.now();
  for (const r of results) {
    const old = state.sources[r.source];
    state.sources[r.source] = {
      updatedAt: now, ok: r.ok, error: r.error, format: r.format, via: r.via, dropped: r.dropped,
      nodes: r.ok || !(old && old.nodes && old.nodes.length) ? r.nodes : old.nodes,
    };
  }
  state.updatedAt = now;
  state.batch = all ? 0 : (batch + 1) % batches;
  await saveState(env, state);
  return { results, batch, batches };
}

function nodesFromState(state) {
  const perSource = SOURCES.map((s) => {
    const c = state.sources[s.id];
    return { source: s.id, path: s.path, ok: !!(c && c.ok),
      error: c ? c.error : "not-fetched-yet", format: c ? c.format : "", via: c ? c.via : "",
      updatedAt: c ? c.updatedAt : 0, dropped: c ? c.dropped : [],
      nodes: c && Array.isArray(c.nodes) ? c.nodes : [] };
  });
  const seen = new Map();
  for (const ps of perSource) {
    for (const raw of ps.nodes) {
      const n = makeNode(raw.protocol, raw, { id: ps.source });
      if (validateNode(n)) continue;
      const key = nodeKey(n);
      if (!seen.has(key)) seen.set(key, n);
    }
  }
  const order = { hysteria2: 0, hysteria: 1, vless: 2, vmess: 3, trojan: 4, ss: 5, ssr: 6, tuic: 7, anytls: 8, juicity: 9, shadowquic: 10, naive: 11, mieru: 12, socks5: 13, http: 14 };
  const nodes = [...seen.values()].sort((a, b) =>
    (order[a.protocol] - order[b.protocol]) || a.source.localeCompare(b.source) || a.server.localeCompare(b.server));
  assignNames(nodes);
  return { nodes, perSource, updatedAt: state.updatedAt || 0 };
}

async function ensureData(env, ctx) {
  let state = await loadState(env);
  let data = nodesFromState(state);
  const fetchedCount = Object.keys(state.sources).length;
  if (!data.nodes.length || fetchedCount < SOURCES.length) {
    // 冷启动或还没轮转完：同步补一批；已有节点时其余靠 cron
    if (!data.nodes.length) {
      await refresh(env);
      state = await loadState(env);
      data = nodesFromState(state);
    } else if (ctx && ctx.waitUntil) {
      ctx.waitUntil(refresh(env).catch(() => {}));
    }
  } else if (Date.now() - data.updatedAt > CACHE_TTL_MS && ctx && ctx.waitUntil) {
    ctx.waitUntil(refresh(env).catch(() => {}));
  }
  return data;
}

// ---------- HTTP ----------
function textResponse(body, contentType = "text/plain; charset=UTF-8", extra = {}) {
  return new Response(body, { status: 200, headers: {
    "Content-Type": contentType, "Cache-Control": "max-age=0, no-cache, no-store", ...extra } });
}
function filterNodes(nodes, url) {
  const only = str(url.searchParams.get("only")).split(",").filter(Boolean);
  const exclude = str(url.searchParams.get("exclude")).split(",").filter(Boolean);
  return nodes.filter((n) =>
    (!only.length || only.includes(n.protocol)) && !exclude.includes(n.protocol));
}

async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (env && env.SUB_TOKEN && path !== "/debug" && path !== "/update") {
    if (url.searchParams.get("token") !== env.SUB_TOKEN) return new Response("unauthorized", { status: 401 });
  }
  if (path === "/debug" || path === "/update") {
    if (!env || !env.DEBUG_TOKEN || url.searchParams.get("token") !== env.DEBUG_TOKEN) {
      return new Response("debug disabled or bad token", { status: 403 });
    }
    if (path === "/update") {
      const r = await refresh(env, { all: url.searchParams.get("all") === "1" });
      return textResponse(JSON.stringify({ refreshed: r.results.map((x) => ({
        source: x.source, ok: x.ok, error: x.error, format: x.format, via: x.via, nodes: x.nodes.length, dropped: x.dropped,
      })), batch: r.batch, batches: r.batches }, null, 2), "application/json; charset=UTF-8");
    }
    const data = nodesFromState(await loadState(env));
    const byProtocol = {};
    for (const n of data.nodes) byProtocol[n.protocol] = (byProtocol[n.protocol] || 0) + 1;
    return textResponse(JSON.stringify({
      updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : null,
      totalNodes: data.nodes.length, byProtocol,
      sources: data.perSource.map((p) => ({ source: p.source, path: p.path, ok: p.ok, error: p.error,
        format: p.format, via: p.via, nodes: p.nodes.length, dropped: p.dropped,
        updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : null })),
    }, null, 2), "application/json; charset=UTF-8");
  }

  const data = await ensureData(env, ctx);
  const nodes = filterNodes(data.nodes, url);
  if (!nodes.length) return new Response("no nodes available yet, try again shortly", { status: 503 });

  if (path === "/clash.yaml" || path === "/clash" || path === "/yaml") {
    return textResponse(renderClashYaml(nodes, data.updatedAt || Date.now()), "text/yaml; charset=UTF-8", {
      "Content-Disposition": 'attachment; filename="proxy-sub.yaml"',
      "profile-update-interval": "6",
    });
  }
  const links = nodes.map(renderShareLink).filter(Boolean);
  if (path === "/raw") return textResponse(links.join("\n") + "\n");
  // 默认 Base64 订阅
  return textResponse(b64encode(links.join("\n")), "text/plain; charset=UTF-8", {
    "profile-update-interval": "6",
    "subscription-userinfo": "upload=0; download=0; total=0; expire=0",
  });
}

export default {
  async fetch(request, env, ctx) {
    try { return await handleRequest(request, env, ctx); }
    catch (e) { return new Response(`Error: ${e && e.message || e}`, { status: 500 }); }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refresh(env).catch(() => {}));
  },
};

// 供本地测试
export const __test = { parseContent, processSource, renderShareLink, renderClashYaml, validateNode, nodeKey, assignNames, splitHostPort, extractLinks, parseShareLink, SOURCES };
