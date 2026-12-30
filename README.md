# Bytey 小字节 · v3.8（验收）

[正式学习端](https://bytey.jerikchan.workers.dev/) · [验收学习端](https://bytey-staging.jerikchan.workers.dev/) · [验收题库后台](https://bytey-staging.jerikchan.workers.dev/admin/) · [AI 操作指南](apps/web/public/bank-guide.md) · [OpenAPI](apps/web/public/openapi.json) · [Agent 工作流程](.agents/skills/bytey-bank/SKILL.md)

默认配置指向独立验收 Worker `bytey-staging` 和 D1 `bytey-staging`。正式环境使用单独的 `wrangler.production.jsonc`，绑定 `bytey-production-v3`，从空白账号开始，未迁移 BY2 认证或生产用户。旧 `bytey-production` 数据库保留为回滚备份，禁止将 v3 迁移直接套在旧库。

## Bytey 品牌 v1（验收）

- Hypor Labs 珠光白为默认品牌，系统深色偏好使用曜石黑图标（不改变现有学习页的浅色 UI 调色）。
- 固定资源版本与 SHA-256：`apps/web/public/brand/bytey/v1/source.json`。本站在运行时仅读取本地资源；原红熊猫学习插画 `panda.webp` 保留。
- 学习端和管理端的导航及 favicon 使用新版标志；Apple Touch、PWA 192/512px 及兼容旧 URL 均同步使用珠光白。保留原 PWA ID、启动地址和 scope；既有 maskable 入口使用符合安全区的全出血 512px 标志。
- Service Worker 将新 SVG/ICO 纳入版本化静态缓存并验证 MIME。构建校验资源摘要；`pnpm run test:brand` 验证移动端、主题选择和离线图标。已安装 Safari/主屏幕图标可能由系统保留旧缓存，需重新添加时再刷新。
- 上游：[Bytey v1 manifest](https://hypor.ccwu.cc/resources/bytey/v1/manifest.json)。

## 本地验证

使用 Node 24 与 pnpm 11.25.0。在仓库根目录依次执行。测试均使用临时 Miniflare D1 和独立会话，默认端口为 4452，请串行执行。

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm test
pnpm run test:ui
pnpm run test:snapshot
pnpm run test:voice
pnpm run test:review
pnpm run test:ux
pnpm run test:editorial
pnpm run test:speaking-bank
```

构建会生成 API 规范、Worker 模块和 out 静态目录。Linux 默认使用打包的无头 Chromium，其他系统可指定 CHROME_BIN。语音回归使用模拟模型，避免测试消耗真实 AI 配额。执行 `pnpm dev` 会在本机启动带 178 道初始题的临时验收站点，仅使用本地数据库。先运行一次 build，源文件变化后重新构建、启动。开发服务器重启会清空本地练习数据。

## v3.8 答题复盘与对话

登录后选一道题（例如 N01），选 Orange 并检查答案。文本和代码题先点「查看参考答案」。游客和口语练习沿用原流程。

- 「复盘我的回答」根据实际作答给出中文点评和英文表达。没有作答时仅提供下方两种对话入口。
- 「知识追问」可以接着完整复盘问原理、反例和变体。试试先问“为什么最后声明的 Orange 没赢？”，再问“只删掉 ID 那条规则呢？”
- 「模拟面试」点击开始后，AI 围绕原题用英文提问。作答后继续追问，至少答一次即可结束并请求点评。可朗读英文问题。支持浏览器听写时可选中文或英文，听写可能联网，校对文字后手动发送。没有麦克风按钮时可用系统键盘。
- 两段对话各自保留在当前题的内存中。关闭弹窗会停止生成，同题重开保留已完成的对话和未发送的草稿。切题或刷新后清空。结束点评也只参考最近 6 轮。对话不执行代码，不影响 XP 和判分。

私有 oRPC `reviewAnswer` 通过 SSE 返回文本，以 null 标记完整结束。服务端按版本读取题目，向 Workers AI 发送本题、作答和当前模式的上下文，开场提问不包含参考答案。对话采用 Qwen2.5-Coder-32B，复盘仍采用 GPT-OSS-20B。每次发送最多 2000 字符，最多附带最近 6 轮完整对话中的用户消息及截取至 3200 字符的 AI 回复。停止或失败的片段不会传入下一轮。Bytey 不把对话正文和草稿写入 D1。

复用现有 AI 绑定和用量表，不需要迁移。按 UTC 日计算，普通账号复盘 5 次、两种对话合计 15 次，管理员两类各 30 次。开始面试、发送消息和结束点评各计一次。复盘每次预留 150 单位、对话每次预留 200 单位（全站共享内部预算），中断、失败和重试也可能消耗额度。

构建后运行 `pnpm run test:review`，使用临时 D1、模拟模型流和移动端 Chromium。普通 `pnpm dev` 未绑定远端模型，真实生成需使用已绑定 Workers AI 的环境。

## v3.3 口语专项（仅验收环境）

- 独立英语口语目录展示 51 道专用 voice 题（17 道原题升级、34 道新增）：面试沟通 12、技术问答 21、场景分析 10、项目经历 8。普通题从全部题库的口述入口进入，不再混进专项。
- 面试题有 15–120 秒目标、自然英文示例、独立短句、逐题评分点、允许的替代答案和词汇；项目示例均为虚构表达样例，不代表真实学习者经历。口语目录支持分类、搜索、随机练习和收藏。
- 按历史 question version 获取评分标准，模型只针对校对后的转写评估关键点；服务端按完全/部分/缺失汇总内容分，并按分类权重合成总分。节奏为基于原始转写的估计；跟读为短句原始转写词级匹配，不等价于发音评估。旧版题和报告仍兼容。
- `packages/database/speaking-draft.ts` 为可审查的发布补丁；题库 API 和管理端完整支持新字段。无 D1 schema 迁移。历史答题/录音记录仍按原题版本保存，本题录音列表仅查询当前题版本。
- 验收包含 mock Workers AI 的端到端 Rubric 测试、浏览器口语分类/筛选/跟读入口、旧版回归；不将 mock 当成真实 AI 模型准确度验收。

## v3.2 题库与作答体验（仅验收环境）

- 考察类型与作答方式分离：知识理解、代码阅读、编程实现、Debug、系统设计 × 单选、多选、文本、代码、口述；实际组合按题目需求选择，旧题型字段保留兼容。
- 多选使用显式正确项索引、服务端精确集合判分、可键盘操作的选择控件；提交后显示结果、主要解析和按需展开的追问及英文答案。文本和编码仍为自评，不宣称自动代码判题。
- 审校初始 178 题，新增 X101–X120 语义化标签、可访问性树、Screen Reader、ARIA、键盘操作及动态内容专项。五道重叠题归档，保留题目版本、原作答和恢复能力。新快照 198 道存储，193 道活跃。
- 结构化补丁见 `packages/database/unslop-draft.ts`，新增原创题见 `packages/database/accessibility-questions.ts`。AI 仍通过已有 OpenAPI / guide / SKILL.md 操作，支持归档和恢复；不新增 CLI 或 MCP。
- 浏览器回归验证语义映射、可访问名称和焦点顺序，不等价于真实 VoiceOver/NVDA/JAWS 播报测试。题库审校并非每题跨浏览器实测；正式发布前请验收。

## v3.1 题目 UX（仅验收环境）

- 七种题型独立标注：选择、代码阅读、技术问答、英语口语、编程、Debug、场景设计。首批 178 道按既有内容与考点预分类，自动标签并不代表已逐题审校；难度留空，示例解析另有结构化结论、推导和干扰项解释。
- 选择由服务端判定；无选项的技术问答、代码阅读、编程、Debug、系统设计先书面作答再对照参考答案自评；仅口语计入口语次数。编程/Debug 不提供自动判题。
- 代码块支持行号、轻量语法高亮、复制、换行及全屏。标记为可验证的题目可在提交后查看静态 HTML/CSS 隔离渲染或运行独立 JS，限制网络、DOM、时间与输出；不是通用 IDE 或面向恶意任意代码的完整沙箱。
- 修改入口仍统一使用原有题库 API 和后台；可选字段、验证约束和示例见操作指南。初始分类通过 `packages/database/ux-draft.ts` 生成可审查的发布补丁，不变更历史快照，不需要 D1 schema 迁移。
- 验收新增测试覆盖移动端作答、静态渲染、JS 输出、超时、网络隔离和结构校验。生产继续使用 v3，验收通过后才另行安排生产发布。

## 项目组织

- apps/web 使用 React、Vite、TanStack Router、Query 和 Suspense。首次进入时立即渲染导航，并行请求公开课程目录与会话。学习路径、题目列表、练习及口语组件使用局部 Suspense/错误边界。账号/进度尚未确认时仍可浏览目录，但禁止作答或写入游客进度，防止误写已登录用户记录。v3.4 公开题库通过单个版本快照加载，内存 Query 缓存派生课程、题库索引、题目字典；IndexedDB 原子持久化最近版本。首次无缓存时显示局部 Skeleton，之后切换页面、关卡、单题、例句无需题库详情请求。回到前台、退出练习及空闲时后台检查发布版本，不整页刷新。
- apps/admin 提供题目编辑、跨关移动、重练标记和 AI 访问令牌管理。
- apps/api 使用 Hono 作为 HTTP 宿主，按 study、account、progress、admin、bank、speaking 划分模块，统一使用 oRPC 实现站内业务接口。Better Auth 与对外 AI REST API 保持原协议。
- packages/contracts 共享 Zod、发布校验、学习规则与语音评分工具。packages/query 管理类型化查询。packages/auth 与 packages/database 管理 Better Auth、Drizzle 表和 D1 迁移。
- 业务数据以 D1 为准。课程清单按批次存入 releases.course，release_items 关联题目版本与关卡，questions 保留历史内容。journal 保存原始事件，members.progress 保存当前掌握状态。seed.json 仅用于初始化及测试。公开练习题包含参考答案，不适合保密考试。
- PWA 在后台预缓存完整小型静态资源图，线上导航优先新入口，连接失败时回退已缓存入口，保留上一代资源；排除 API 和管理端。公开题库快照独立存于 IndexedDB，不缓存私有账号或评测。游客进度在 localStorage，用户录音在本机 IndexedDB。登录用户作答在线提交，未成功的操作仅在当前页面内存中保留，退出前请确认同步。清理站点数据会删除本机记录。

## oRPC 分层与目录

- `packages/contracts/{contracts,public-contract,schemas,voice-contract,token-contract}.ts`：共享输入和输出 Zod 契约；前端不依赖 Worker 或数据库实现。
- `packages/query/{transport,study,auth}.ts`：oRPC transport 与 TanStack Query 的类型化 queryOptions / mutationOptions，公开查询与需会话的调用独立客户端；Better Auth 使用原生 SDK。
- `apps/api/modules/`：业务路由、服务、题库读取仓储；`middleware/` 管理来源校验与请求体大小，`context.ts` 统一会话与授权。仅公开课程数据可缓存；用户进度、账号、后台与口语均 no-store。
- `apps/web/src/`：app 启动与页面状态编排、routes 页面/懒加载边界、layouts 导航、features 按业务领域（account、achievements、learning-path、progress、question-bank、quiz、speaking）组织 UI 与逻辑；components 与 lib 为公共组件/工具。
- `apps/admin/src/`：app 会话与 Query Provider，features/editor 管理题库编辑工作区、侧栏、表单和工作区状态，features/tokens 管理 AI 令牌。

站内全部业务请求通过 oRPC：公开 `study.catalog / snapshot / manifest / index / questions`；私有 `sync / reviewAnswer / history / account.session / account.claimOwner / admin.overview / admin.library / admin.publish / admin.tokens.list / issue / revoke / speaking.history / transcribe / evaluate / delete`。录音使用 oRPC multipart File（非 base64 JSON），上限为 120 秒 WAV。私有端点使用 `/api/rpc`，公开端点使用 `/api/public-rpc` 的 GET RPCLink；不使用凭证发起公开请求。外部 AI 不必安装 JavaScript SDK，继续使用稳定的 `/api/bank/v1/*` REST + OpenAPI + Bearer Token，原有 REST 路径也保留兼容先前缓存的页面和 PWA。

## 学习端读取 API

新版前端通过以下 oRPC procedure 请求（GET，按 oRPC 协议编码参数）；对应旧 REST 路径仅作为兼容层。所有读接口公开、无登录依赖：

| oRPC procedure（兼容 REST 路径）                                  | 用途                                                                                      | 缓存                          |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------- |
| study.snapshot（oRPC GET）                                        | 完整发布快照（可指定 release；缺省为当前版本），学习端唯一题库数据请求                    | 最新 ETag，指定版本 immutable |
| study.manifest（GET /api/study/manifest）                         | 最新发布版本、课程结构、题号与掌握度 epoch                                                | ETag 重新验证                 |
| study.index（GET /api/study/index?release=1）                     | 题号、标题、英文/中文题干、优先级、是否单选及可选题型/标签/难度；进入题库/复习/口语时加载 | 版本化、24h immutable         |
| study.questions（GET /api/study/questions?release=1&ids=N01,N02） | 指定发布版本内完整题目，最多 40 个不同题号；超限 400，未知版本/题目 404                   | 版本化、24h immutable         |
| study.catalog（GET /api/catalog）                                 | 轻量发布版本检查，练习期间不切换版本                                                      | ETag 重新验证                 |

v3.4 学习端的完整快照包含课程、题目正文、判分 epoch / version 和可兼容口语录音版本，含归档记录以保留历史一致性，列表本地排除归档。索引和题目字典由同一份快照派生，不再分批请求或预取详情；旧 manifest/index/questions 与 REST 接口保留兼容旧客户端。首次没有有效缓存时请求一次最新快照；临时网络/服务故障只重试一次，非临时错误保留手动重试。后续 IndexedDB 读取有效快照，后台轻量 catalog 检查版本，下载候选快照并完整校验后，在非练习、无未同步操作时原子切换。正在作答固定自己的快照；新版本同步失败继续使用旧快照。IndexedDB 不可用时降级为网络及内存，不新增离线写入/冲突合并。公开题库版本单调递增，回滚生成新 release；如果维护人员直接破坏性重置数据库，应同步清理公开快照缓存或更换缓存命名版本。

## 验收要点

1. 手机访问学习端，完成第一关中的单选，查看错题、复习、收藏与英语口语。使用学习设置创建邮箱账号，在另一浏览器登录并核对同步。
2. 首次开通后台请使用验收 D1 控制台的 `SELECT code FROM owner_setup WHERE id=1`。只在自己的后台输入，首次成功后即作废。普通学习账号不能签发令牌。
3. 按操作指南签发最小范围的短期令牌。用同一份快照的 revision 和各题 version 批量预览。检查 diff、reset、affected，再提交。冲突返回 409，必须重新预览。回滚会创建新发布记录。
4. 改题时保留正在进行的练习。新练习采用新版本。代码、正确选项或标记为 major 的变更会使掌握度失效。仅修正文案或解析保留掌握度。原版作答仍按历史版本判定。
5. 单选由服务端核对。书面与口述由学习者自评，XP 仅表示练习进度。录音由用户主动提交后才会调用 Workers AI。登录、授权、录音评测和云端记录均需联网。

## 部署边界

默认 wrangler.jsonc 仅指向验收环境；wrangler.production.jsonc 独立指向生产 Worker 和新生产库。生产使用 Cloudflare Workers Builds 从 main 自动构建部署应用代码；题库发布、数据库迁移和破坏性操作均不随自动构建执行。手动上线前先验收、检查绑定与迁移，并使用 Cloudflare Secrets 为不同环境配置独立随机 BETTER_AUTH_SECRET。不要把访问令牌、数据库授权码或用户资料放进 Git。只有管理员浏览器会话可以签发、撤销令牌。API 自动发布和回滚只允许当前验收地址与本地测试地址。生产发布保留人工审批，自动部署不改变 AI 发布和回滚权限。

生产部署命令（仅经人工确认后执行）：

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
npx wrangler d1 migrations list DB --config wrangler.production.jsonc --remote
# 确认备份、迁移和配置后，才允许执行：
npx wrangler deploy --config wrangler.production.jsonc
```

新生产库已应用 0001–0004，写入 Wrangler 迁移账本并初始化 178 道题的 release 1。以后只应用新迁移；不要重跑 seed 或清空现有库。原生产版本与旧库用于紧急回退；不要自动重置生产库。

本版支持游客与邮箱密码登录，生产按配置支持 GitHub 和 Google。邮箱登录不依赖邮件服务，目前未启用邮件验证和密码重置。

题目源自个人整理的面试资料。A 类为候选人所述主题，B 类为公开题库题意，C 类为改编，D 类为模拟。练习选项为自编，题目不代表公司确认的逐字原题。

### v3.3.1 口语词汇与解析 UX

51 道口语题的核心词汇补齐美式 IPA、技术语境中文释义和原创双语例句，支持词汇、例句分别朗读。只有真实引用时显示参考资料；移除无来源的占位区块。词汇补充不改变掌握度，旧录音仅在内容与评分标准完全相同（忽略 vocabularyDetails）且 epoch 相同的情况下兼容。

### v3.4 学习端快照 UX（仅验收环境）

常用学习页面和口语 UI 静态导入，组件职责仍分离。原录音存储与题库共用 Dexie 依赖，保留用户主动开启麦克风、转写和评测的异步边界。版本激活保持历史录音兼容并按 epoch 重新计算掌握度；不变更 D1 和题库发布 API。

## v3.5 应用自动更新与登录

应用版本来自根 package.json；构建 ID 依据前端静态资源图、Service Worker 和应用版本生成；题库修订来自当前已激活的公开快照，三者相互独立。发布时生成 /version.json 及 HTML 元数据。Service Worker 启动、回前台、恢复网络及空闲定期后台检查新构建；验证静态资源完整后等待激活。答题（含录音）、未同步操作、存储失败及打开对话框期间不自动重载。更新检查或安装失败继续使用当前版本；从学习设置可检查并手动更新。更新不清除 IndexedDB、localStorage 或登录 Cookie。首次从旧版 PWA 升级可能需要重新打开应用或在线刷新一次；需在真实 iOS/Android 上验收。

### 登录配置

- 验收 Worker 不设置 SOCIAL_AUTH_ENABLED，不需要第三方 OAuth 密钥，保持游客和邮箱登录。生产 Worker 设 SOCIAL_AUTH_ENABLED=true。服务端只有在对应 client ID 和 secret 均存在时才启用 provider；oRPC account.providers 只返回布尔值，前端保留不可点击的未配置选项。
- GitHub：使用已有 OAuth App，Authorization callback URL 为 `https://bytey.jerikchan.workers.dev/api/auth/callback/github`。
- Google：Web application OAuth client，Authorized redirect URI 为 `https://bytey.jerikchan.workers.dev/api/auth/callback/google`。
- 仅在生产 Worker Secrets 中设置 GITHUB_CLIENT_ID、GITHUB_CLIENT_SECRET、GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET；绝不写入 Git、前端或构建环境。配置完整即启用，无需修改源码。Better Auth 负责 OAuth state、回调、账号关联与会话，Hono 限定可用 provider、固定同源跳转与限流。
- 验收命令：`pnpm test:oauth` 验证 provider 状态、授权 URL、无效回调状态和调用者参数限制；`pnpm test:update` 启动本地浏览器模拟两次静态发布，验证练习中延迟激活、坏版本回退、手动重试。
- 自动部署：Cloudflare Workers Builds 监听 main，构建运行 pnpm install --frozen-lockfile、pnpm typecheck、pnpm build，部署使用 wrangler.production.jsonc；不执行 D1 迁移或题库发布。

## v3.6 专项练习

Karat 专项从当前不可变快照读取题目和排序（`karat`），共享闯关掌握度。口语入口固定本轮模式；跟读、非口语主答题的额外英文口述写入独立 voice-practice 事件，不改变掌握、错题、XP。关联题通过 `related` 获取真实题干并加入当前轮次。题库第 6 版的确定性变更见 `packages/database/karat-draft.ts`；生产发布须单独验收。

## v3.7 学习界面精简

题库共用搜索和可展开筛选器；口语保留面试回答 / 跟读、单个分类选择及技术知识点筛选。专项改为一个训练内容选择器，保留七阶段自测。答题页减少重复标签、将英文参考回答置于词汇之前，相关题目直接展示题名、题干及加入练习入口。筛选条件在本轮答题返回后保留；不更改题库第 6 版、学习进度协议、登录及快照缓存策略。验收使用 `pnpm test:karat`、`pnpm test:speaking-bank`。

### v3.7.1 输入体验

普通作答及代码作答输入框使用至少 16px 字号，避免 iOS 聚焦时自动缩放；保留主动双指缩放。书面作答可在支持 SpeechRecognition / webkitSpeechRecognition 的浏览器中听写，默认英文、可切换中文，在本机记住语言；仅插入识别完成的文字，不覆盖已有作答，不调用 Bytey 语音转写或评测 API，也不保存音频。浏览器可能使用联网识别服务，权限拒绝、服务异常或不支持时可继续使用系统键盘听写。真实 iOS PWA 的识别支持和麦克风行为需设备验收。
