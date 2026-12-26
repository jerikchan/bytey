# Bytey · 小字节

**A little smarter, byte by byte.**

产品定位：Duolingo for Developers。Bytey 是独立开发的程序员闯关学习工具，与 Duolingo 无隶属关系。吉祥物 Bytey 是一只喜欢编程的小熊猫。

[打开 Bytey](https://bytey.jerikchan.workers.dev/) · [GitHub 仓库](https://github.com/jerikchan/bytey)

## Bytey 2.3

学习端和[题库管理](https://bytey.jerikchan.workers.dev/admin/)共用一个 Cloudflare Worker。Next.js 静态导出负责学习端，React 和 Vite 构建后台。Hono 处理同源 API，oRPC 与 Zod 共享接口，TanStack Query 管理历史查询。Drizzle 和 D1 保存档案、会话、作答记录和版本化题库。每天 19:27 UTC 清理过期会话和未完成的授权。

- 游客练习保存在当前浏览器。要迁移旧进度，在原设备和原网址打开学习设置，点“启用云同步”。创建档案只复制一次已有进度，不会编造单次作答历史。登录已有账号时保留独立的游客进度。
- 保存好 BY2 同步密钥，持有者可登录。服务器只存摘要，丢失密钥后没有邮件找回。会话有效期 30 天。在其他设备点“已有密钥”。在共享设备离开前请联网同步并退出。
- 已登录用户的离线操作按账号暂存在 IndexedDB。重连或回到页面后按批重放，D1 按事件去重，按答题时的题目版本校验单选。口述题由用户自评。XP 用于个人练习，游客导入值和自评不适合作为竞赛排行依据。
- 学习成就中可查看间隔复习和最近 30 次云端作答。答错后 10 分钟重练，连续答对按 1、3、7、14、30 天复习。
- 首次管理员开通需在已登录设备打开后台。项目所有者在自己的 D1 控制台执行 `SELECT code FROM owner_setup WHERE id=1`，将结果填入后台，仅可使用一次。不要把授权码或密钥写入仓库、日志或工单。

## 英语口语

打开「英语口语」后选择面试回答或听句跟读，再选择题目。浏览器需要 HTTPS 或 localhost，并取得麦克风权限。每次录音 1–120 秒，开始录音会暂停朗读。录音中切换到后台时尝试结束录制。游客可以离线练习和回听。浏览器语音包可能需要网络。

- 2.2 使用 MediaRecorder 和 Web Audio 在设备端解码为单声道 16 kHz WAV。IndexedDB 按用户、题目版本和模式暂存最近一次录音，每个档案最多 16 条。可单独删除，正常退出登录时清除该档案本机录音。
- 2.3 仅在登录并点击提交后调用 Workers AI。音频从当前 Worker 传给 Whisper Large V3 Turbo，应用不在 D1 或 R2 保存音频。转写、时长、停顿估计和反馈保存到 D1。本题记录显示最近 10 条，可单条删除。转写前请避免在录音中包含秘密或他人个人信息。
- 跟读按单词级编辑距离计算匹配度，点词可以慢听。面试允许校对转写后调用 GPT-OSS-20B。技术、清晰度、语法、结构和节奏五项按 35%、20%、15%、15%、15% 合成。节奏仅按原始转写的语速、填充词和本机估计的 1.2 秒以上停顿计算。所有分数供练习，不评判音素和口音，不自动发放 XP。
- 每个 UTC 日学员 5 次转写、管理员 30 次，评测同样限次。请求推理前原子预占额度，失败也可能消耗额度。全站每天预留最多 8000 个估算单位，其他 Worker 的使用量不在此计数内，实际以 Cloudflare 为准。额度用尽后可继续自评。
- 本地构建后运行 `VOICE_BROWSER=1 npm run test:cloud` 可测试录音、离线刷新、评测和重练。浏览器需安装 Chromium，可通过 `TEST_WAV` 指定合成语音文件。该测试使用本地模拟 AI。Wrangler 的 AI 绑定使用远端推理，实际提交会消耗配额。

## GitHub 和 Google 登录

在学习设置中选择已经启用的平台。第一次登录新账号会创建学习档案，复制当前游客进度。**已有 BY2 密钥时先用密钥登录，再绑定第三方账号**，这样能保留原进度和管理员身份。同一个档案可以各绑定一个 GitHub 和 Google 账号。公开昵称相同的账号不会自动合并。第三方登录新建的档案不生成 BY2 密钥。

两个平台可独立启用。生产主页为 `https://bytey.jerikchan.workers.dev/`。在 Cloudflare Dashboard 的 Workers & Pages → bytey → Settings → Variables and Secrets 中以 Secret 类型保存相应配置，部署后刷新学习设置。不要填写在 GitHub Actions、客户端代码或题库里。

| 授权平台 | 使用的回调地址 | Worker Secrets |
|---|---|---|
| [GitHub OAuth App](https://github.com/settings/applications/new) | `https://bytey.jerikchan.workers.dev/api/auth/oauth/github/callback` | `GITHUB_CLIENT_ID` 和 `GITHUB_CLIENT_SECRET` |
| [Google Auth Platform](https://console.cloud.google.com/auth/clients) 的 Web application | `https://bytey.jerikchan.workers.dev/api/auth/oauth/google/callback` | `GOOGLE_CLIENT_ID` 和 `GOOGLE_CLIENT_SECRET` |

Google 请先配置应用品牌和受众，测试阶段添加测试账号。更换域名时在平台同步更新完整回调地址。管理后台可复制当前域名的回调地址。访问 `/api/providers` 只能查看已配置的平台和本人的绑定状态。启用后用不同浏览器分别测试登录、绑定和重新登录。

授权使用一次性 state、PKCE S256 和 HttpOnly Cookie。未完成的授权在 10 分钟后失效，暂存的游客进度在消费回调或过期清理时删除。应用只通过服务端访问用户资料接口，以 GitHub 用户 ID 或 Google sub 识别账号。仅保存身份关联、学习档案和会话摘要，不持久化第三方访问令牌。绑定冲突时保留双方的档案。未配置的平台显示“暂未开放”，仍可用密钥登录。

## 本地开发

推荐 Node 24。以下命令只操作本地 D1。开发学习界面也可以运行 `npm run dev`，完整测试需要 Wrangler 同时提供 API 和前端。

```sh
npm ci
npm run typecheck
npm run test:cloud
npm run build
npx wrangler d1 execute bytey-production --local --file=migrations/0001_initial.sql
npx wrangler d1 execute bytey-production --local --file=migrations/0002_oauth.sql
npx wrangler d1 execute bytey-production --local --file=migrations/0003_speaking.sql
node scripts/seed.mjs > .wrangler/seed.sql
npx wrangler d1 execute bytey-production --local --file=.wrangler/seed.sql
npx wrangler dev --local --ip 127.0.0.1 --port 4420
```

另开终端运行 `npx playwright install chromium`、`npm test`、`node tests/pwa.mjs`、`node tests/sync.mjs`。同步测试只连接本机，会创建本地测试档案。仅在独立测试库可用环境变量 `LOCAL_OWNER` 传入本地一次性授权码，验证发布和前台读取。

## 数据

app/bank.json 为 178 张练习卡。N 系列 89 张，Q 系列 26 张主卡与 38 张变体，T 系列 12 道对话衍生模拟题，E 系列 13 张英文提示卡。题目依据个人整理的面试题库第 14 版整理，已剔除个人经历和内部流程。A 项为公开候选人所述主题，B 为公开题库题意，C 为改编，D 为模拟。选择项均是练习设计，正确项存放在 options 第一项，展示时打乱。Q 系列按改编与练习处理。题目不代表任何公司确认的逐字原题。app/course.ts 管理单元与关卡以及重点 20 题。新增题目或修改判分请在后台发布。每次发布都保留旧版本，学习端联网重开时获取变更。题干、解析与来源对所有人公开，请勿加入个人资料或内部文件。静态基线与 D1 的第一版需保持一致。

构建后可执行 `BROWSER_OAUTH=1 npm run test:cloud`。测试用 Miniflare 模拟两家授权服务，验证 PKCE、重放保护、原档案绑定、账号隔离、取消授权、重复登录和浏览器跳转，不调用真实 OAuth 服务。真实授权联调请使用独立开发应用，将四个本地配置放到不入库的 `.dev.vars`。

## 主屏幕应用与离线练习

使用 HTTPS 或本机 localhost 打开已构建的网站，在学习设置中查看缓存状态。iPhone 可通过 Safari 分享菜单添加到主屏幕。首次在主屏幕打开时请保持联网至缓存完成。安卓可使用浏览器安装菜单。离线不保证能打开外部来源或使用系统在线语音。浏览器清除存储、切换域名或更换主屏应用容器可能使进度不可见。

生产构建的 make-sw.mjs 按内容生成 sw.js 和预缓存清单。worker.js 负责安装、离线读取及清理旧版本。可在本地服务开启后执行 node tests/pwa.mjs 测试六种屏宽和断网刷新。单文件 HTML 仅作本地使用，不能直接安装为 PWA。

## Git 自动部署（Cloudflare Workers Builds）

Cloudflare Workers Builds 已连接 `jerikchan/bytey`。只有推送到 `main` 的提交会触发生产部署。Cloudflare 在仓库根目录使用 Node.js 24 执行 `npm run build`，校验通过后执行 `npx wrangler deploy`。部署由 Cloudflare 管理，无需 GitHub Actions 或在仓库中保存 Cloudflare 密钥。

构建校验离线资源、题库和后台文件。生产 D1 已初始化，常规部署不会重置数据。新增数据库迁移须先在本地验证，确认目标库和恢复方案后单独执行。其他账户部署时请创建独立 D1 并替换 wrangler.jsonc 中的库名、ID 和 Worker 名称。Library 中的 Markdown 不会自动写入生产题库。
