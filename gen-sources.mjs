// 生成 src/sources.js：ipupdate 全部节点配置槽位（2026-12-21 枚举仓库文件树）
// 排除：warp（空模板）、DAZE/brook/goflyway/lightsocks/etgo 的 ini（小众 GUI 格式，无分享链接/Clash 等价物）
// fanqiang 无现成节点配置，不纳入。
import { writeFileSync } from "node:fs";

const paths = [];
const add = (...ps) => paths.push(...ps);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// backup 两层：ip / ipp
for (const layer of ["ip", "ipp"]) {
  const b = `backup/img/1/2/${layer}`;
  for (const i of range(1, 6)) add(`${b}/clash.meta2/${i}/config.yaml`);
  for (const i of range(1, 4)) add(`${b}/hysteria/${i}/config.json`);
  for (const i of range(1, 4)) add(`${b}/hysteria2/${i}/config.json`);
  for (const i of range(1, 2)) add(`${b}/juicity/${i}/config.json`);
  for (const i of range(1, 2)) add(`${b}/mieru/${i}/config.json`);
  if (layer === "ip") add(`${b}/naiveproxy/config.json`);
  for (const i of range(1, 2)) add(`${b}/naiveproxy/${i}/config.json`);
  for (const i of range(1, 4)) add(`${b}/quick/${i}/config.yaml`);
  for (const i of range(1, 2)) add(`${b}/shadowquic/${i}/client.yaml`);
  if (layer === "ip") add(`${b}/singbox/config.json`);
  for (const i of range(1, 2)) add(`${b}/singbox/${i}/config.json`);
  for (const i of range(1, 4)) add(`${b}/xray/${i}/config.json`);
}
// 仓库根目录类别
add("clash/config.yaml", "clash/2/config.yaml", "clash/3/config.yaml");
add("clash.meta/config.yaml", "clash.meta/2/config.yaml", "clash.meta/3/config.yaml");
add("clash.meta2/config.yaml", "clash.meta2/2/config.yaml", "clash.meta2/3/config.yaml");
add("metawj/config.yaml", "metawj/2/config.yaml", "metawj/3/config.yaml");
add("quick/config.yaml", "quick/3/config.yaml");
add("hysteria/config.json", "hysteria/2/config.json");
add("hysteria2/config.json", "hysteria2/2/config.json");
add("singbox/config.json");
add("xray/config.json", "xray/2/config.json");
add("juicity/1/config.json", "mieru/1/config.json", "naiveproxy/config.json");
add("trojan/config.json", "trojan-go/config.json");
add("v2rayN/config.json", "v2rayN/2/config.json");
add("v2rayN/guiNConfig.json", "v2rayN/2/guiNConfig.json");
for (const i of range(3, 8)) add(`v2rayN/${i}/guiNConfig.json`);
add("SSROT/config.json");
add("SS/ssconfig.txt", "SS-Kcptun/ssconfig.txt", "SS-v2ray/ssconfig.txt", "ssr/ssconfig.txt", "ssr-wj/ssconfig.txt");

function slug(p) {
  return p
    .replace(/^backup\/img\/1\/2\//, "backup-")
    .replace(/\/(config|client|guiNConfig|ssconfig)\.(json|yaml|txt)$/, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
const seen = new Set();
const sources = paths.map((p) => {
  let id = slug(p);
  if (seen.has(id)) id = `${id}-b`;
  seen.add(id);
  return { id, path: p };
});
const out = `// 上游源列表：free9999/ipupdate 全部节点配置槽位（共 ${sources.length} 个，2026-12-21 枚举）\n` +
  `// 主源 GitLab raw，失败自动切 67867867.xyz 镜像。warp 空模板与 ini 小众格式未纳入。\n` +
  `const SOURCES = ${JSON.stringify(sources, null, 1)};\n`;
writeFileSync(new URL("./src/sources.js", import.meta.url), out);
console.log(`sources: ${sources.length}`);
