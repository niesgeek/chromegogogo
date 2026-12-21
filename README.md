# chromegogogo

从 [free9999/ipupdate](https://gitlab.com/free9999/ipupdate)（[bannedbook/fanqiang](https://github.com/bannedbook/fanqiang)
的 ChromeGo 节点池更新仓库）抓取全部 107 个节点配置槽位，解析、校验、语义去重后，
在 Cloudflare Workers 上输出订阅。fanqiang 本身只有教程文档、没有现成节点配置，不作为节点源。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/niesgeek/chromegogogo)

## 部署（二选一）

### 方式一：一键部署

点上面的 Deploy to Cloudflare 按钮，按提示授权 GitHub 和 Cloudflare，
填写 `DEBUG_TOKEN`（自己编一串随机字符），部署完成。KV 命名空间会自动创建并绑定。

### 方式二：Workers Builds 导入仓库

1. Cloudflare Dashboard → Workers & Pages → Create → Workers → **Import a repository**，
   选择 `niesgeek/chromegogogo`。
2. 构建设置保持默认即可：Build command `npm run build`，Deploy command `npx wrangler deploy`。
   `wrangler.jsonc` 里已声明 Worker 名、入口、KV 绑定（不写 id，部署时自动创建）和 Cron。
3. 部署后在 Worker → Settings → Variables and Secrets 里加 `DEBUG_TOKEN`；
   可选加 `SUB_TOKEN` 给订阅地址加口令。

本地开发：`npm install && npm run dev`；手动部署：`npm run deploy`。

## 输出地址

把域名换成你的 Worker 域名（默认 `chromegogogo.<你的子域>.workers.dev`）：

| 路径 | 内容 |
| --- | --- |
| `/` | Base64 分享链接订阅（v2rayN / Shadowrocket 等） |
| `/raw` | 明文分享链接 |
| `/clash.yaml` | Clash / Mihomo YAML 配置（Clash Verge Rev 直接订这个） |
| `/debug?token=XXX` | 每源状态：成功/失败、格式、节点数、丢弃原因（不含凭据） |
| `/update?token=XXX` | 手动刷新一批源；加 `&all=1` 一次刷全部 107 个 |

过滤参数：`?only=hysteria2,vless` 只留指定协议；`?exclude=juicity,shadowquic,mieru,naive`
排除小众协议（个别客户端遇到不认识的协议会整份导入失败时用）。
Clash YAML 本身不含 naive（Mihomo 不支持）。

## 行为说明

- 覆盖 ipupdate 全部节点槽位：backup 的 ip/ipp 两层（clash.meta2、hysteria、hysteria2、
  juicity、mieru、naiveproxy、quick、shadowquic、singbox、xray）加根目录的
  clash、clash.meta、clash.meta2、metawj、quick、hysteria/hysteria2、singbox、xray、
  juicity、mieru、naiveproxy、trojan、trojan-go、v2rayN、SSROT、ssconfig.txt。
  warp 是空模板、DAZE/brook/goflyway/lightsocks/etgo 是小众 ini 格式，未纳入；根目录 juicity/1、mieru/1 目前是空文件，保留槽位以便上游填充后自动纳入。
- 主源 GitLab raw，失败或无有效节点时自动切 67867867.xyz 镜像；并发 3、单源超时 10 秒、
  429/5xx 重试一次。单个源坏掉只影响它自己；刷新失败保留该源旧节点，不会把订阅刷空。
- 输出前校验必填字段/端口/服务器地址，残缺链接直接丢弃并在 `/debug` 记原因。
  同一节点在多处出现时按语义去重，只留一份。
- 107 个源分 5 批轮转抓取（每批 25 个，Cron 每 15 分钟一批），避免超免费版子请求上限；
  首次访问先出一批节点，约 75 分钟补齐全部，想立刻全量访问一次 `/update?token=XXX&all=1`。
- 节点名形如 `[hysteria2] backup-ipp-hysteria2-1-1`，能看出协议和来源槽位。

## 源码结构

- `src/worker.js`：主逻辑（解析器、校验、去重、渲染、抓取、缓存、路由）
- `src/sources.js`：107 个上游源列表；`gen-sources.mjs` 重新生成
- `src/vendor/js-yaml.js`：内嵌的 js-yaml（MIT），解析 YAML 配置
- `build.mjs`：构建单文件入口 `src/index.js`（已提交，导入部署时也会自动重建）
- `test/`：合成样本测试，`npm test` 运行

节点均为上游公开配置，本项目只做提取与格式转换，不保证可用性，请遵守所在地法律法规。
