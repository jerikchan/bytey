# Bytey 小字节 · v3 验收版

[学习端](https://bytey-staging.jerikchan.workers.dev/) · [题库后台](https://bytey-staging.jerikchan.workers.dev/admin/) · [AI 操作指南](apps/web/public/bank-guide.md) · [OpenAPI](apps/web/public/openapi.json) · [Agent 工作流程](.agents/skills/bytey-bank/SKILL.md)

本分支针对独立 Worker `bytey-staging` 和 D1 `bytey-staging`。从空白账号开始，未迁移 BY2 认证或生产用户。禁止把这里的迁移直接套在旧生产库上。现有生产构建使用 npm 和旧部署参数，未来合并前需单独切换构建与数据库配置。

## 本地验证

使用 Node 24 与 pnpm 11.25.0。在仓库根目录依次执行。测试均使用临时 Miniflare D1 和独立会话，默认端口为 4452，请串行执行。

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm test
pnpm run test:ui
pnpm run test:voice
```

构建会生成 API 规范、Worker 模块和 out 静态目录。Linux 默认使用打包的无头 Chromium，其他系统可指定 CHROME_BIN。语音回归使用模拟模型，避免测试消耗真实 AI 配额。执行 `pnpm dev` 会在本机启动带 178 道初始题的临时验收站点，仅使用本地数据库。先运行一次 build，源文件变化后重新构建、启动。开发服务器重启会清空本地练习数据。

## 项目组织

- apps/web 使用 React、Vite、TanStack Router、Query 和 Suspense。首次进入时并行加载会话和题库版本。当前 178 道题按发布版本整包预取，所有关卡共用一份内存快照，答题时不逐题请求。公开目录按 ETag 重新验证，带版本的只读快照可缓存 24 小时。返回前台、退出练习及空闲期间检查新版本。
- apps/admin 提供题目编辑、跨关移动、重练标记和 AI 访问令牌管理。
- apps/api 使用 Hono，提供 Better Auth、oRPC 学习进度与后台服务、语音接口和 AI REST API。
- packages/contracts 共享 Zod、发布校验、学习规则与语音评分工具。packages/query 管理类型化查询。packages/auth 与 packages/database 管理 Better Auth、Drizzle 表和 D1 迁移。
- 业务数据以 D1 为准。课程清单按批次存入 releases.course，release_items 关联题目版本与关卡，questions 保留历史内容。journal 保存原始事件，members.progress 保存当前掌握状态。seed.json 仅用于初始化及测试。公开练习题包含参考答案，不适合保密考试。
- PWA 缓存网页静态资源，排除 API 和管理端。游客进度在 localStorage，用户录音在本机 IndexedDB。登录用户作答在线提交，未成功的操作仅在当前页面内存中保留，退出前请确认同步。清理站点数据会删除本机记录。

## 验收要点

1. 手机访问学习端，完成第一关中的单选，查看错题、复习、收藏与英语口语。使用学习设置创建邮箱账号，在另一浏览器登录并核对同步。
2. 首次开通后台请使用验收 D1 控制台的 `SELECT code FROM owner_setup WHERE id=1`。只在自己的后台输入，首次成功后即作废。普通学习账号不能签发令牌。
3. 按操作指南签发最小范围的短期令牌。用同一份快照的 revision 和各题 version 批量预览。检查 diff、reset、affected，再提交。冲突返回 409，必须重新预览。回滚会创建新发布记录。
4. 改题时保留正在进行的练习。新练习采用新版本。代码、正确选项或标记为 major 的变更会使掌握度失效。仅修正文案或解析保留掌握度。原版作答仍按历史版本判定。
5. 单选由服务端核对。口述由学习者自评，XP 仅表示练习进度。录音由用户主动提交后才会调用 Workers AI。登录、授权、录音评测和云端记录均需联网。

## 部署边界

仓库中的 wrangler.jsonc 仅指向验收环境。使用 Cloudflare Secrets 配置随机 BETTER_AUTH_SECRET。不要把访问令牌、数据库授权码或用户资料放进 Git。只有管理员浏览器会话可以签发、撤销令牌。API 自动发布和回滚只允许当前验收地址与本地测试地址。生产发布保留人工审批，分支不含生产自动发布任务。

本版支持游客与邮箱密码登录。邮箱登录不依赖邮件服务，目前未启用邮件验证和密码重置。

题目源自个人整理的面试资料。A 类为候选人所述主题，B 类为公开题库题意，C 类为改编，D 类为模拟。练习选项为自编，题目不代表公司确认的逐字原题。
