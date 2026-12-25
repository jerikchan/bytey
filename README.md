# Bytey · 小字节

**A little smarter, byte by byte.**

产品定位：Duolingo for Developers。Bytey 是独立开发的程序员闯关学习工具，与 Duolingo 无隶属关系。吉祥物 Bytey 是一只喜欢编程的小熊猫。

[打开 Bytey](https://bytey.jerikchan.workers.dev/) · [GitHub 仓库](https://github.com/jerikchan/bytey)

当前域名首次打开时可读取同源旧版学习记录，不跨域同步。

基于 Next.js App Router、TypeScript、React、Tailwind CSS 的中英文面试训练。静态导出，无需后台。题目代码以纯文本呈现。界面与角色为原创设计。练习数据存放在本机 localStorage，不同浏览器或网址各自记录。英文朗读使用系统 SpeechSynthesis，是否联网由设备语音引擎决定。口述题由用户自评。

## 运行

使用 Node 22.12+ 或 24，运行 npm ci 和 npm run dev。npm run build 会导出 out/。npm run offline 会额外生成可直接用浏览器打开的 Bytey.html。

## 手动部署（可选）

使用 npx wrangler login 登录自己的 Cloudflare 账户。核对 wrangler.jsonc 中的 name，避免与已有项目重名。运行 npm run deploy，将 out 目录发布为 Workers 静态资源。也可以将 out 目录内容打包到 ZIP 根目录，上传至 Cloudflare Pages 的 Direct Upload。请只上传构建文件。发布后题目和解答均可公开读取，不要加入私密信息。

## 数据

app/bank.json 为 178 张练习卡。N 系列 89 张，Q 系列 26 张主卡与 38 张变体，T 系列 12 道对话衍生模拟题，E 系列 13 张英文提示卡。题目依据个人整理的面试题库第 14 版整理，已剔除个人经历和内部流程。A 项为公开候选人所述主题，B 为公开题库题意，C 为改编，D 为模拟。选择项均是练习设计，正确项存放在 options 第一项，展示时打乱。Q 系列按改编与练习处理。题目不代表任何公司确认的逐字原题。app/course.ts 管理单元与关卡以及重点 20 题。加入新题后在关卡中分配一次。

## 冒烟测试

运行 npm run build，另开终端在项目目录运行 python3 -m http.server 4420 --directory out，再执行 npx playwright install chromium 和 npm test。可通过 TEST_URL 指定测试站点，通过 CHROME_BIN 指定已有 Chromium 可执行文件。覆盖桌面、手机、错题、收藏、口语自评、刷新与单元切换。

## 主屏幕应用与离线练习

使用 HTTPS 或本机 localhost 打开已构建的网站，在学习设置中查看缓存状态。iPhone 可通过 Safari 分享菜单添加到主屏幕。首次在主屏幕打开时请保持联网至缓存完成。安卓可使用浏览器安装菜单。离线不保证能打开外部来源或使用系统在线语音。浏览器清除存储、切换域名或更换主屏应用容器可能使进度不可见。

生产构建的 make-sw.mjs 按内容生成 sw.js 和预缓存清单。worker.js 负责安装、离线读取及清理旧版本。可在本地服务开启后执行 node tests/pwa.mjs 测试六种屏宽和断网刷新。单文件 HTML 仅作本地使用，不能直接安装为 PWA。

## Git 自动部署（Cloudflare Workers Builds）

Cloudflare Workers Builds 已连接 `jerikchan/bytey`。只有推送到 `main` 的提交会触发生产部署。Cloudflare 在仓库根目录使用 Node.js 24 执行 `npm run build`，校验通过后执行 `npx wrangler deploy`。部署由 Cloudflare 管理，无需 GitHub Actions 或在仓库中保存 Cloudflare 密钥。

每次推送到生产分支会启动静态导出、生成离线缓存并校验题库、图标和离线文件。任何一步失败都会阻止本次发布。在 Builds 查看提交 SHA 和发布日志。题库源文件为 app/bank.json，Library 中的 Markdown 不会直接触发构建。
