import type { Library, Patch } from "../contracts/bank";
import {
  taskType,
  answerMode,
  type TaskType,
  type AnswerMode,
} from "../contracts/question";
import type { Entry } from "../contracts/contracts";
import { accessibilityQuestions } from "./accessibility-questions";

type Card = Entry["q"];
// Original IDs remain resolvable, but these are genuinely overlapping drills,
// not distinct related concepts (e.g. selector variants stay active).
export const duplicateOf = {
  T07: "N28",
  T08: "N19",
  T06: "N47",
  T05: "N61",
  Q22: "Q06",
} as const;

// English prompt and Chinese meaning are independent and equivalent. No answer
// hints, missing diagrams, unspecified starting inputs or generic agent prose.
const prompts: Record<string, [string, string]> = {
  N01: [
    "Which color is applied to Text in this snippet?",
    "这段代码中的 Text 最终显示什么颜色？",
  ],
  N02: ["What color is applied to Text?", "Text 最终显示什么颜色？"],
  N04: [
    "What are the child's computed color and font size?",
    "子元素的计算 color 和 font-size 分别是什么？",
  ],
  N13: [
    "What is the used border-box width of this element?",
    "该元素实际使用的 border-box 宽度是多少？",
  ],
  N14: [
    "What does console.log print, assuming left-to-right layout, no scrollbar and no transform?",
    "假设从左向右布局、无滚动条且无 transform，console.log 输出什么？",
  ],
  N15: [
    "What scrollTop values are logged for the hidden and clip boxes, respectively?",
    "hidden 与 clip 两个盒子分别打印什么 scrollTop？",
  ],
  N21: [
    "Which colored box appears above the other in their overlapping area?",
    "两个色块的重叠区域，哪个颜色的盒子位于上方？",
  ],
  N25: ["What are the final widths of A and B?", "A、B 的最终宽度分别是多少？"],
  N26: [
    "What are the three track widths, and on which row is C placed?",
    "三个网格轨道的宽度分别是多少？C 位于第几行？",
  ],
  N30: [
    "Identify the accessibility problems in both controls. Replace them with native HTML that supports an accessible name and keyboard activation.",
    "指出两个控件的无障碍问题，使用提供可访问名称和键盘激活能力的原生 HTML 修复。",
  ],
  N32: [
    "Rewrite the markup with a primary navigation, main content, named results section and independently meaningful product article. Explain when a plain list would be preferable.",
    "将代码改为主导航、主要内容、具名结果分区和可独立理解的商品文章。说明什么时候普通列表更合适。",
  ],
  N33: [
    "What is the exact order of the four console logs?",
    "四次 console 输出的准确顺序是什么？",
  ],
  N34: ["What is the exact log order?", "日志的准确顺序是什么？"],
  N36: ["What is the exact order of the logs?", "日志的准确顺序是什么？"],
  N42: [
    "What are all the logs, including the caught error name? How would you avoid the error?",
    "包括捕获的错误名称在内，所有日志是什么？怎样避免该错误？",
  ],
  N43: [
    "After the script, which text is inside #a and #b?",
    "脚本执行后，#a 和 #b 分别包含什么文本？",
  ],
  N48: [
    "The server returns HTTP 404 with valid JSON. How does load(url)'s returned promise settle?",
    "服务器返回 HTTP 404 且 JSON 有效，load(url) 返回的 Promise 如何 settle？",
  ],
  N52: ["What are the two logged numbers?", "两次打印的数字分别是多少？"],
  N53: [
    "What are the logged values and the caught error type?",
    "所有日志的值和捕获的错误类型是什么？",
  ],
  N66: [
    "What are the used line-height values of the two child elements? Do not calculate line box heights.",
    "两个子元素的 used line-height 分别是多少？不要求计算整个 line box 高度。",
  ],
  N50: [
    "For the rows below, write expressions for the names, total inventory value (price × stock), the item with ID 2, whether any item is out of stock, and whether all are in stock.",
    "对下方数据写表达式：名称、库存总价值（price×stock）、ID 2 对象、是否有缺货、是否全部有库存。",
  ],
  N56: [
    "Use the provided window.getTodos() mock returning {todos:[{id,userId,todo}]}. Group tasks by userId, render one labelled section and a list per user, and handle invalid or empty responses.",
    "使用 window.getTodos() mock 返回 {todos:[{id,userId,todo}]}。按 userId 分组，每用户一个有标题的分区和列表，处理无效与空响应。",
  ],
  N57: [
    "Normalize raw.items into {id,name,price} with price in dollars. Ignore invalid rows (missing id, non-string title, invalid or negative integer cents). Filter names by case-insensitive substring and preserve price zero.",
    "把 raw.items 转成 {id,name,price}，价格为美元。忽略缺 id、非字符串 title、无效或负整数分值的行。名称不区分大小写按子串筛选，保留 0 价格。",
  ],
  N58: [
    "Build a vanilla JS product search. window.searchProducts(query) returns a Promise of {items:[{id,title,price_cents}]}; empty query returns all products. Trigger on user input, render loading, results, empty and error safely. This first stage does not require debounce or race handling.",
    "原生 JS 实现商品搜索：window.searchProducts(query) 返回 Promise<{items:[{id,title,price_cents}]}>，空查询返回全部。用户输入触发请求，安全展示加载、结果、空与错误；基础阶段暂不要求防抖和竞态处理。",
  ],
  N59: [
    "Extend the product search with trailing 300ms debounce. Query p starts a slow request; the user enters pen while p is pending and p completes before pen is sent. Ensure no stale success, error or loading update is rendered, including when the input is cleared.",
    "商品搜索添加尾部 300ms 防抖。p 发出慢请求，用户输入 pen 后，在 pen 发出前 p 已返回。确保旧成功、错误和 loading 更新均不呈现，包括清空输入。",
  ],
  N86: [
    "This loop alternates layout reads and writes. Explain when it can force synchronous layout, rewrite it to avoid repeated reads, and describe a performance measurement.",
    "循环交替执行布局读取与写入。解释何时可能同步强制布局，重写以避免重复读取，并说明性能测量。",
  ],
  N68: [
    "What is the computed overflow-y of .wrap?",
    " .wrap 的计算 overflow-y 是什么？",
  ],
  N70: [
    "Build a page with header, main and footer. With short content the footer must touch the viewport bottom; with long content it must follow the content without overlap. Don't use fixed positioning.",
    "实现包含 header、main、footer 的页面。短内容时 footer 位于视口底部，长内容时跟随内容且不遮挡。禁止 fixed 定位。",
  ],
  N71: [
    "An outer box is 240px wide and 180px tall, containing a 60px by 40px orange box. Vertically center the inner box, preserve left alignment and dimensions, then explain its offset if the outer height becomes 240px. Assume no padding or border.",
    "外框宽 240px、高 180px，内含 60×40px 橙色盒子。仅垂直居中并保留左对齐和尺寸；外框高变为 240px 时偏移是多少？无 padding 或 border。",
  ],
  N76: [
    "Given legacySearch(q, callback), which returns nothing and calls callback(error, data) once asynchronously, implement search(q) returning a Promise. Show success and error handling.",
    "legacySearch(q, callback) 无返回值，异步调用一次 callback(error, data)。实现返回 Promise 的 search(q)，展示成功与异常处理。",
  ],
  N79: [
    "Implement exact and substring search on product names. Ignore non-string names, trim and normalize queries and names to NFC, compare case-insensitively, and explain preprocessing cost.",
    "实现商品名精准与子串搜索。忽略非字符串名称，去除首尾空白、NFC 规范化并忽略大小写，说明预处理开销。",
  ],
  N81: [
    "Implement fetchAll(fetchPage). fetchPage(cursor) returns {items, nextCursor}; the initial cursor and terminal nextCursor are null. Retain the first item per ID and stop repeated cursors or excessive pages.",
    "实现 fetchAll(fetchPage)。接口返回 {items, nextCursor}，初始 cursor 与结束 nextCursor 都是 null。按 ID 保留首条，阻止重复游标或过多页。",
  ],
  N88: [
    "Build a phone table. The async search API accepts a text query and returns {items: [{id,name,os,price}]}. Apply OS and maximum-price filters locally. Handle pending, empty and error states; avoid stale results.",
    "实现手机列表：异步搜索 API 接收文字并返回 {items:[{id,name,os,price}]}。OS、最高价格在本地筛选。处理加载、空、失败和旧响应。",
  ],
  N89: [
    "Implement a Load More controller for api(query, {offset, limit}) returning {items, hasMore}. Load 20 at a time, merge by ID, retry errors, prevent duplicate requests and reject stale pages after the query changes.",
    "实现 Load More 控制器：api(query,{offset,limit}) 返回 {items,hasMore}。每次 20 条，按 ID 合并、错误重试、防重复请求，新查询后丢弃旧页。",
  ],
  N80: [
    "Implement a feature flag service around fetchFlag(key), which resolves a boolean. Cache results (including false), share in-flight requests, expose refresh and subscriptions, and allow failed requests to be retried.",
    "围绕返回布尔值的 fetchFlag(key) 实现功能开关服务。缓存结果（含 false）、共享在途请求、提供刷新和订阅，失败允许重试。",
  ],
  T09: [
    "Assume the buttons have no other styles. Which invisible button reserves its layout space and can still receive pointer clicks?",
    "假定没有其他样式，哪个不可见按钮仍占据布局空间且可接收鼠标点击？",
  ],
  T10: ["What does run() return to its caller?", "run() 向调用者返回什么？"],
  T12: [
    "The latest search request succeeds with an empty items array. What should the UI do?",
    "最新搜索请求成功返回空 items 数组，界面应如何处理？",
  ],
  Q01: [
    "A React request counter starts at pending=0 and completed=0. Two clicks start separate successful requests before either settles. What should the counters be after each click and completion, and how can state updates avoid stale values?",
    "React 请求计数器初始 pending=0、completed=0。两次点击启动独立成功请求，均在任一完成前发出。各次点击和完成后的计数是多少？如何避免陈旧 state？",
  ],
  Q02: [
    "In a search UI, query A starts first, AB starts next, AB resolves first, and A resolves last. Explain the incorrect result, fix it and design a deterministic regression test.",
    "搜索中先发 A 再发 AB，AB 先返回、A 后返回。解释错误结果、修复并设计可控顺序的回归测试。",
  ],
  Q03: [
    "Build a React table from an API that returns all orders with id and name. Filter by a case-insensitive name substring and paginate 10 rows per page. Handle loading, failure and empty results, and reset to page 1 when the query changes.",
    "构建 React 表格：API 返回全部含 id/name 的订单，不区分大小写按名称子串筛选，每页 10 行。处理加载、失败、空结果；修改查询时回到第一页。",
  ],
  Q04: [
    "A React effect depends on roomId. It logs setup and its cleanup logs the captured roomId. Starting with A, mount, change only theme, change roomId to B, then unmount. Predict logs in production and with root StrictMode in development.",
    "React Effect 依赖 roomId，setup 输出当前房间、cleanup 输出捕获的房间。初始 A，挂载、仅修改主题、切换 B、卸载。分别预测生产和开发根 StrictMode 下的日志。",
  ],
  Q05: [
    "A fixed-data React table rerenders all rows when an unrelated parent setting changes. What would you measure, and when would moving state, memo, useMemo or useCallback help?",
    "React 表格数据固定，父组件无关设置变化时所有行重渲染。测量什么？何时下移状态或用 memo、useMemo、useCallback？",
  ],
  Q06: [
    "A list renders rows with their array index as key. Each row has local input state. After sorting Amy and Ben in reverse order, Amy's draft appears in Ben's row. Explain and fix it; describe a test.",
    "列表用数组索引作为 key，每行有本地输入状态。将 Amy、Ben 倒序后 Amy 的草稿显示在 Ben 行。解释、修复并设计测试。",
  ],
  Q07: [
    "A component fetches details in useEffect(..., []) even when recordId changes. A second handler mutates an item in the rows array in place. Reproduce and fix each bug and describe a regression test.",
    "组件在 useEffect(...,[]) 取详情，recordId 改变也不重取；另一个 handler 原地修改 rows 中的项。分别复现、修复并设计回归测试。",
  ],
  Q08: [
    "Build a vanilla JS order list. GET /orders returns a JSON array of {id,name,status}. Render safely, filter by name and status, and restore all rows matching the status when the text query is cleared. Handle HTTP and network errors.",
    "原生 JS 实现订单列表。GET /orders 返回 {id,name,status} 数组，安全渲染、按名称和状态筛选；清空文字恢复符合当前状态的全部行。处理 HTTP 与网络错误。",
  ],
  Q09: [
    "Design a remote autocomplete for products. Discuss the request contract, debounce and stale responses, cache boundaries, loading/error/empty states, and keyboard selection.",
    "设计商品远程联想，说明接口契约、防抖与陈旧响应、缓存边界、加载/错误/空状态和键盘选择。",
  ],
  Q10: [
    "A table with thousands of rows is slow on initial load, input filtering and scrolling. How do you distinguish network, computation and rendering costs, choose optimizations, and verify them?",
    "数千行表格首载、筛选输入和滚动都慢。如何区分网络、计算与渲染开销，选择优化并验证？",
  ],
  Q11: [
    "Predict the complete console output in the browser and explain the synchronous, microtask and timer phases.",
    "预测浏览器完整控制台输出，解释同步、微任务与定时器阶段。",
  ],
  Q12: [
    "Implement useDebounce(value, delay) in React. The initial value is available immediately; each change restarts the full delay. Clean up on delay changes and unmount.",
    "实现 React useDebounce(value,delay)，初值立即可用，每次变化重新等待完整 delay；延迟变化和卸载时清理。",
  ],
  Q13: [
    "Introduce yourself in under two minutes. Describe one real technical decision that you personally owned, your contribution, the trade-off and how you verified the result.",
    "两分钟内介绍自己，描述真实项目中你亲自负责的一项技术决策、个人贡献、权衡与验证结果。",
  ],
  Q14: [
    "Implement shortestPath(grid, start, end) for a rectangular grid: 0 is passable, 1 is blocked, four-direction moves cost one step. Return -1 if unreachable or invalid; explain time and space complexity.",
    "实现矩形网格 shortestPath(grid,start,end)：0 可通行，1 障碍，四邻每步代价 1。不可达或无效返回 -1，并分析复杂度。",
  ],
  Q16: [
    "Convert a class component with local input and a roomId-based subscription to a function component. Subscribe on mount or roomId change, unsubscribe on cleanup, and append messages without stale state.",
    "将含本地输入及 roomId 订阅的类组件改为函数组件。挂载或房间变化时订阅、清理时退订，追加消息不使用陈旧 state。",
  ],
  Q17: [
    "A tooltip must measure its DOM dimensions and correct its position before the first visible paint. When is useLayoutEffect appropriate, how does it differ from useEffect, and what is its performance cost?",
    "Tooltip 需要测量 DOM 尺寸并在首次可见绘制前修正位置。何时使用 useLayoutEffect，与 useEffect 有何差别、有什么性能成本？",
  ],
  Q18: [
    "A controlled search input and a locally filtered table are siblings. Where should query and source rows live, which props should each receive, and which values can be derived?",
    "受控搜索输入与本地筛选表格是兄弟组件。query 和原始数据应放哪里，各自接收哪些 props，哪些值可以派生？",
  ],
  Q19: [
    "Implement the layout of a product search page from this description: a title, labelled search field and responsive product cards; use multiple columns on wide screens and one on narrow screens. Explain how you verify layout and semantics.",
    "按文字规格实现商品搜索页面：标题、有 label 的搜索框和响应式卡片；宽屏多列、窄屏单列。说明如何验证布局与语义。",
  ],
  Q20: [
    "Given a GraphQL API to list sessions (id, title, joined) and register a session by ID, design a React list with per-session pending/error states. Handle failed submissions and repeated clicks.",
    "GraphQL API 查询活动(id,title,joined)，按 ID 报名。设计 React 列表和每项 pending/error，处理失败与重复点击。",
  ],
  Q21: [
    "You have a React/TypeScript starter and a mock API returning product rows. In a time-limited interview, plan a search results panel with loading, success, empty and retryable error states. Explain what you would clarify and test first.",
    "已有 React/TS 脚手架和模拟商品 API，限时设计带加载、成功、空与可重试错误态的搜索面板。说明先澄清和测试什么。",
  ],
  Q23: [
    "In React 19, two requests set the same product's absolute quantity, and the second finishes first. Explain what a Transition guarantees, what it does not, and how to enforce the latest intent on both UI and server.",
    "React 19 中两次请求设置同一商品的绝对数量，第二次先完成。说明 Transition 的保证与限制，如何让 UI 与服务器都遵循最新意图。",
  ],
  Q24: [
    "A React table feels faster after optimizing filtering. Describe a controlled before/after experiment using Profiler commits, actualDuration, input latency and result correctness.",
    "React 表格筛选优化后感觉变快。设计控制变量的前后对比，使用 Profiler commit、actualDuration、输入延迟和结果正确性验证。",
  ],
  Q25: [
    "In React 19, implement a session registration form using useActionState. register(eventId) resolves on success and rejects on failure. Show pending/error states, retry, and how to prevent duplicate registration.",
    "React 19 使用 useActionState 实现报名表单。register(eventId) 成功 resolve、失败 reject。展示 pending/error、重试及防重复报名。",
  ],
  Q26: [
    "An order nickname should update immediately in React 19, then reconcile with the server. Design optimistic updates for a failed save and two overlapping renames without reverting a later success.",
    "React 19 中订单昵称立即显示新值，再与服务器协调。设计失败保存及两次重叠改名的乐观更新，不能撤销后续成功。",
  ],
  "Q01-V1": [
    "The handler runs once with n=0. Predict the value logged and the final committed state. What changes if the first update uses a functional updater?",
    "handler 在 n=0 时执行一次。预测日志和最终提交的 state；若首个更新改为函数式更新，结果如何？",
  ],
  "Q01-V2": [
    "In React 18+ createRoot, one input handler calls setText(next), then startTransition(() => setFilter(next)), then schedules a Promise callback that logs text. Which work may be interrupted, what does the callback read, and how can commits be observed?",
    "React 18+ createRoot 的同一输入 handler 依次 setText(next)、startTransition 更新 filter、在 Promise 回调打印 text。何者可能中断、回调读到什么、如何观察真实 commit？",
  ],
  "Q02-V1": [
    "A search changes from A to B. The old request ignores AbortSignal and still resolves after B; then the component unmounts. How do you prevent stale success/error updates and test cleanup?",
    "搜索从 A 切换 B，旧请求忽略 AbortSignal 且在 B 后完成，随后卸载。如何避免陈旧成功或失败更新并测试清理？",
  ],
  "Q02-V2": [
    "Rename one record from A to B, then C. C succeeds before B fails. What should the UI show, how do you recover if the latest request fails, and how do you reconcile server ordering?",
    "同一记录 A 改 B 再改 C，C 先成功而 B 后失败。UI 显示什么？最新请求失败如何恢复，如何协调服务器写入顺序？",
  ],
  "Q03-V1": [
    "A server-paginated search API returns items and total for query, page and pageSize. The user changes the query or total shrinks so the current page no longer exists. How should the component adjust page and reject stale results?",
    "服务端分页接口按 query/page/pageSize 返回 items/total。用户修改查询或总数缩减导致页码越界时，怎样调整页码并拒绝陈旧响应？",
  ],
  "Q03-V2": [
    "A cursor-paginated list has already displayed page one. Page two fails, and retry may return duplicate IDs. Design state transitions for retry, merge and end-of-list without losing loaded rows.",
    "游标分页已显示第一页，第二页失败且重试可能返回重复 ID。设计重试、合并、结束状态，不丢已加载内容。",
  ],
  "Q04-V1": [
    "An effect subscribes to roomId and returns unsubscribe. How would you verify one active subscription after mount, room changes, theme-only updates, and unmount, including development StrictMode?",
    "Effect 订阅 roomId 并返回退订函数。如何验证挂载、换房、仅主题变化、卸载时活跃订阅数，包括开发 StrictMode？",
  ],
  "Q04-V2": [
    "A parent passes a newly created options object on every render; its roomId and serverUrl don't change when a label is edited. Why does an effect depending on options reconnect, and how can it depend on actual connection identity?",
    "父每次渲染新建 options 对象，仅编辑标签时 roomId/serverUrl 不变。依赖 options 的 Effect 为什么重连？如何依赖真实连接标识？",
  ],
  "Q05-V1": [
    "A memoized row rerenders when an unrelated parent toggle changes. It receives an inline callback and a new options object each render. How would you isolate the causes and verify the fix?",
    "memo 行在父无关开关变化时重渲染，每次收到新 callback 和 options。如何分离原因并验证？",
  ],
  "Q05-V2": [
    "A context value contains theme and selectedId. Theme-only consumers rerender when selectedId changes. Compare splitting the context with moving selection state down, and describe how to measure both.",
    "Context 同时包含 theme 和 selectedId，选中项更新导致只读主题的组件重渲染。比较拆 Context 和下移选中状态，说明测量方法。",
  ],
  "Q06-V1": [
    "A keyed list allows editing a row, then reordering and filtering it out and back in. Explain what stable keys preserve, what unmount loses, and how to keep drafts across filtering.",
    "使用稳定 key 的列表可编辑、重排、过滤移除并恢复一行。key 能保留什么、卸载会丢什么，如何让草稿跨过滤保留？",
  ],
  "Q06-V2": [
    "Switching from customer A to B must discard local unsaved input; switching back reloads A. Preserve the parent filters and pagination. Where should the key and state boundaries be?",
    "从客户 A 切换 B 要丢弃未保存输入，切回重新加载 A；保留父筛选与分页。key 和 state 边界如何设置？",
  ],
  "Q07-V1": [
    "A task update succeeds and persists after refresh, but the displayed remaining-task count is wrong. With three pending tasks and one completed, what should the count be, where would you debug, and how would you test it?",
    "任务更新成功且刷新后正确，但待办数显示错误。三项待办完成一项后应为多少、排查哪里、怎样测试？",
  ],
  "Q07-V2": [
    "A page has three bugs: filters reset after refresh, one failed request opens duplicate error dialogs, and the core delete action does nothing. You have time to investigate two. Explain how you prioritize, reproduce and verify them.",
    "页面有三个故障：刷新丢筛选、一次失败弹出重复错误框、核心删除操作无效。只能排查两项，说明优先级、复现与验证方法。",
  ],
  "Q08-V1": [
    "A DOM order list is rebuilt on every search result. Implement row flag buttons that work for new rows, do not register duplicate handlers and preserve flags by order ID.",
    "原生 DOM 订单列表每次搜索后重绘；实现动态新增行可用的标记按钮，不重复注册 handler，并按订单 ID 保留状态。",
  ],
  "Q08-V2": [
    "Highlight literal search matches in a DOM results list, including '*' and '('. Preserve input focus and caret while updating the result count and empty state. How would you avoid HTML injection?",
    "在 DOM 结果中按字面高亮查询（含 * 和 (），更新计数与空态时保留输入焦点和光标，如何防止 HTML 注入？",
  ],
  "Q09-V1": [
    "A user navigates autocomplete results with arrow keys while a newer async result replaces the options. Explain focus, active option identity, Enter, Escape and three tests.",
    "用户用方向键浏览联想结果时，新异步结果替换选项。说明焦点、活动项标识、Enter、Escape 及三个测试。",
  ],
  "Q09-V2": [
    "Autocomplete searches customers and transactions through two APIs. One returns late or fails, and the user may switch tenants. Design partial results, retry and cache identity without cross-tenant stale results.",
    "联想通过两个 API 查客户与交易，其中一个迟到或失败，用户可能切租户。设计部分结果、重试、缓存标识及跨租户旧数据防护。",
  ],
  "Q10-V1": [
    "A table scrolls poorly with 10,000 variable-height rows. Design virtualization, row-size measurement and scroll anchoring. Explain how to measure improvement against a 100-row control.",
    "一万条不定高表格滚动卡顿。设计虚拟化、尺寸测量、滚动锚点，用 100 行对照说明如何量化收益。",
  ],
  "Q10-V2": [
    "A 100,000-row table has a slow initial load, but even a cached page is sluggish. How would you separately diagnose transfer, parsing and React commit costs, then choose server and client optimizations?",
    "十万行表格初载慢，缓存页切换仍卡。如何分开诊断传输、解析、React commit 并选择服务端与客户端优化？",
  ],
  "Q11-V1": [
    "Predict the five console logs in order. Explain when the nested microtask enters the queue.",
    "预测五次日志的顺序，说明嵌套微任务何时入队。",
  ],
  "Q11-V2": [
    "Predict the Promise and timer logs from this var loop. What changes if var becomes let, and why?",
    "预测 var 循环的 Promise 与 timer 日志。改成 let 后改变什么、为什么？",
  ],
  "Q12-V1": [
    "For a trailing value debounce with a delay change that restarts the full wait, design fake-timer tests for 299/300ms, a shorter/longer new delay, and unmount.",
    "尾部值防抖约定延迟变化重新计完整时间。设计 299/300ms、延迟缩短/变长及卸载的假定时器测试。",
  ],
  "Q12-V2": [
    "Implement a trailing-only debounced React callback supporting cancel and flush, retaining the last arguments and using the latest committed callback. Define cleanup and test repeated flush.",
    "实现尾部防抖 React callback，支持 cancel/flush，保留最后参数并使用最新已提交回调。定义清理并测试重复 flush。",
  ],
  "Q13-V1": [
    "Describe a real React performance or correctness issue you personally diagnosed. What evidence led you to the root cause, what did you change, and how did you verify it?",
    "描述你亲自诊断的真实 React 性能或正确性问题。什么证据定位根因、改了什么、如何验证？",
  ],
  "Q13-V2": [
    "Describe a real product requirement you helped clarify. What was ambiguous, what trade-off did you make, and how did you and stakeholders agree the acceptance criteria?",
    "描述你参与澄清的真实需求。歧义在哪、做了哪些取舍、如何与相关方确认验收标准？",
  ],
  "Q14-V1": [
    "Implement distances(grid, sources) on a rectangular grid, where 0 is traversable and 1 blocked. Return the four-direction distance to the nearest valid source, or -1 for blocked/unreachable cells. Handle duplicate or invalid sources and empty input.",
    "实现矩形网格 distances(grid,sources)，0 可走、1 障碍。返回每格到最近合法源的四邻距离，障碍/不可达为 -1，处理重复、无效源和空输入。",
  ],
  "Q14-V2": [
    "For grid [[1,0],[0,1]], count connected land regions and their largest area under four-neighbor and eight-neighbor rules (1 is land). Explain how to implement both without modifying the input.",
    "对 [[1,0],[0,1]] 网格（1 为陆地），分别计算四邻和八邻的连通区域数与最大面积；说明如何不修改输入实现两种规则。",
  ],
  "Q15-V1": [
    "Compare recursive DFS, explicit-stack DFS and queue BFS on a balanced binary tree and a skewed chain of n nodes. State auxiliary-space bounds and what structures create them.",
    "对 n 节点的平衡二叉树与退化单链，比较递归 DFS、显式栈 DFS、队列 BFS 的辅助空间及原因。",
  ],
  "Q15-V2": [
    "Implement a queue for BFS without relying on Array.shift. Explain how to reclaim consumed slots, and why vertices should be marked visited when enqueued rather than dequeued.",
    "实现不依赖 Array.shift 的 BFS 队列，说明如何回收已消费元素，以及为何入队时标记访问优于出队时标记。",
  ],
  "Q16-V1": [
    "A chat component subscribes to room A, switches to B and then A again. A disconnected subscription may still deliver a queued callback. How do you prevent obsolete messages from being appended?",
    "聊天组件订阅 A、切 B、再切 A，已断开的订阅仍可能收到排队回调。如何阻止失效消息被追加？",
  ],
  "Q16-V2": [
    "A record editor receives refreshed server data for the same ID while the user has a dirty draft. Switching ID should prompt before losing edits. How would you separate cached data, draft state and identity?",
    "同 ID 的编辑器有未保存草稿时收到服务端刷新，切 ID 前需确认。如何区分缓存数据、草稿和组件身份？",
  ],
  "Q17-V1": [
    "A tooltip must fit inside the viewport, including when its contents grow after opening. Design measurement, placement, resize/scroll handling and cleanup; explain when to use a layout effect.",
    "Tooltip 需要在视口内显示，含打开后内容变高。设计测量、放置、resize/scroll 及清理，说明 layout effect 的使用时机。",
  ],
  "Q17-V2": [
    "Returning from an item detail to an asynchronously loaded list should restore the previous scroll anchor. When is it safe to restore, and how do you handle virtualized rows and later refreshes?",
    "从详情返回异步加载列表需恢复滚动锚点。何时安全恢复，如何处理虚拟列表与后续刷新？",
  ],
  "Q18-V1": [
    "A filter bar, result count and Reset button are separate components. Applied filters must survive browser Back and Forward. Design shared state, URL synchronization and derived results.",
    "筛选栏、结果计数和重置按钮分属不同组件，已应用筛选须支持浏览器前进后退。设计共享状态、URL 同步与派生结果。",
  ],
  "Q18-V2": [
    "A filter dialog has temporary draft values and applied values. Only Apply should fetch results. Explain open, edit, Cancel, Apply and page reset behavior.",
    "筛选弹窗有临时草稿和已应用值，仅 Apply 请求结果。说明打开、编辑、取消、应用与页码重置行为。",
  ],
  "Q19-V1": [
    "A desktop product-card grid must work at narrow width and 200% zoom, with long names and keyboard navigation. Describe semantic DOM order and the CSS changes; explain how you test reflow.",
    "桌面商品卡片网格需适应窄屏、200% 缩放、长名称与键盘导航。说明语义 DOM 顺序、CSS 调整与回流验证。",
  ],
  "Q19-V2": [
    "A search page has three states: results, no matches, and a failed request. Design the persistent title/filter area and the content/action for each state, including keyboard access.",
    "搜索页有结果、无匹配与请求失败三态。设计持续存在的标题/筛选区和各态的内容、操作及键盘可访问性。",
  ],
};

const oralPrompts: Record<string, [string, string, string]> = {
  E01: [
    "An interviewer gives you HTML and CSS without saying whether to report computed styles or visual layout. Ask one precise clarification in English.",
    "面试官未明确是计算样式还是视觉布局，请用英文问一个准确的澄清问题。",
    "区分 computed styles 和实际布局输出。",
  ],
  E02: [
    "Two CSS declarations conflict. Explain your first two checks before comparing selector specificity.",
    "两条 CSS 声明冲突。英语说明在比较 specificity 前先核对哪两项。",
    "确认相同元素、属性和层叠优先顺序，而不是直接比较权重。",
  ],
  E03: [
    "A sticky header fails to stick. Tell the interviewer what you would inspect in DevTools.",
    "Sticky header 不生效，用英语说明会在 DevTools 检查什么。",
    "最近滚动容器、计算 overflow、实际滚动空间及 inset。",
  ],
  E04: [
    "A parent sets color:red!important and the child has its own color:blue. Explain why the child is blue.",
    "父元素 color:red!important，子元素直接 color:blue。英语解释子元素为什么是蓝色。",
    "继承值不参与与子元素直接声明的层叠竞争。",
  ],
  E05: [
    "You are given window.searchProducts(query) with no documented return shape. Ask about the response and behavior for an empty query.",
    "给出 window.searchProducts(query) 但返回结构未知，用英语询问返回值和空查询行为。",
    "明确返回 Response 还是已解析对象，以及空查询约定。",
  ],
  E06: [
    "You have ten minutes to build an API search list. State what you will implement first and what states you will add next.",
    "十分钟实现 API 搜索列表。用英语说先实现哪部分，再完善哪些状态。",
    "先打通成功路径，再处理加载、空、失败和边界。",
  ],
  E07: [
    "A legacy function registers a callback and returns undefined. Explain why awaiting the registration does not wait for the callback result.",
    "旧函数注册 callback 后返回 undefined，英语解释为什么 await 注册不能等到回调结果。",
    "回调稍后执行，需包装返回 Promise 才能等待异步结果。",
  ],
  E08: [
    "Does debouncing a search input guarantee that responses arrive in order? Answer briefly in English.",
    "对输入防抖能否保证响应顺序？英文简答。",
    "防抖减少请求次数，不保证响应顺序；需要取消/版本保护。",
  ],
  E09: [
    "A user searches A, then B, then A again. Explain why comparing the returned query with the current input is insufficient.",
    "用户查询 A→B→A，用英语解释为何只比较返回 query 与当前输入不足。",
    "同一查询有不同请求代次，必须识别最新 generation。",
  ],
  E10: [
    "Explain how you would reproduce an out-of-order search-response bug using a deterministic mock.",
    "英语说明如何用确定性的 mock 复现搜索响应乱序。",
    "控制完成次序，让最新先返回、旧请求后返回，再断言页面不回退。",
  ],
  E11: [
    "An API product name contains HTML-like characters. Explain how you will render it safely and why.",
    "API 商品名含类似 HTML 的字符，英语解释安全渲染方法及原因。",
    "将 API 数据视作不可信文本，不直接解析为 HTML。",
  ],
  E12: [
    "You do not know a precise browser layout edge case during a code-reading interview. Respond honestly and propose a way to verify it.",
    "代码阅读面试中不确定浏览器布局边界行为。用英语真实说明并提出验证方法。",
    "明确不确定性、提出可验证假设和最小实验。",
  ],
  E13: [
    "Time is nearly over in a coding interview. The basic feature works, but edge cases are not all tested. Give a concise progress and risk summary.",
    "限时编码即将结束，基础功能已完成但边界未全部测。用英语简述进度与风险。",
    "说明已实现和已验证内容、剩余风险及下一项测试，不虚报。",
  ],
};

const overrides: Record<string, Partial<Card>> = {
  Q01: {
    taskType: "knowledge",
    answer:
      "正确轨迹为 1/0 → 2/0 → 1/1 → 0/2，每次启动加 pending，成功加 completed，finally 减 pending。React handler 捕获某次 render 的 state；并发请求用函数式更新 setPending(n=>n+1)、setCompleted(n=>n+1)、setPending(n=>n-1)，而非根据过时闭包直接替换。具体错误数值取决于错误实现和完成顺序。",
  },
  Q04: {
    taskType: "code-reading",
    code: `useEffect(() => {
  console.log("setup", roomId);
  return () => console.log("cleanup", roomId);
}, [roomId]);`,
    codeLanguage: "jsx",
    answer:
      "生产：setup A；主题变化无输出；切 B 时 cleanup A、setup B；卸载 cleanup B。根 StrictMode 的开发初次挂载额外探测一次 setup A、cleanup A，再走正常 setup A。cleanup 捕获本轮 roomId。",
  },
  Q05: {
    answer:
      "用固定数据和同一开关操作记录 Profiler 的 commit、actualDuration 与哪些行渲染。无关父状态优先下移；若昂贵行接受稳定 props，可试 memo。仅在确有收益时稳定 callback 或计算结果，复测同一交互。筛选本身若改变行数据，相关行更新是正常行为。",
  },
  Q16: { taskType: "coding", answerMode: "code" },
  Q19: { taskType: "coding", answerMode: "code" },
  Q20: { taskType: "coding", answerMode: "code" },
  "Q04-V1": { taskType: "debug", answerMode: "text" },
  "Q08-V1": { taskType: "coding", answerMode: "code" },
  "Q08-V2": { taskType: "coding", answerMode: "code" },
  "Q14-V2": {
    taskType: "knowledge",
    answerMode: "text",
    answer:
      "四邻时两个陆地互不相连：区域数 2，最大面积 1；八邻时对角连通：区域数 1，最大面积 2。用独立 visited，遍历每个未访问陆地且入栈时标记；四邻/八邻仅改变方向列表。复杂度 O(RC)，额外空间 O(RC)。",
  },
  "Q15-V2": { taskType: "coding", answerMode: "code" },
  "Q16-V1": { taskType: "debug", answerMode: "text" },
  N28: { taskType: "knowledge", answerMode: "text" },
  N45: { taskType: "coding", answerMode: "code" },
  N61: { taskType: "knowledge", answerMode: "text" },
  N62: { taskType: "debug", answerMode: "text" },
  T04: { taskType: "knowledge", answerMode: "single" },
  T12: { taskType: "knowledge", answerMode: "single" },
  N04: {
    answer:
      "Blue · 24px。子元素的直接 color 声明获胜；它没有直接 font-size 声明，因此继承 24px。父元素的 !important 不会随继承传播。",
  },
  N51: {
    code: "const rows=[{id:2,price:10},{id:1,price:2},{id:2,price:3},{id:3,price:2}];",
  },
  N57: {
    code: "const raw={items:[{id:1,title:'Pen',price_cents:199},{id:2,title:'Pencil',price_cents:0},{id:3,title:null,price_cents:300}]}; const query='PEN';",
  },
  N58: {
    code: "",
    codeLanguage: "text",
    answer:
      "监听 input，并在初始化时调用 search('')。每次先显示 loading，再 await window.searchProducts(query)，校验 items 数组；用 createElement 和 textContent 渲染商品名称和价格，空数组显示 empty，reject 或无效响应展示 error。不要将用户或 API 文本拼入 innerHTML。此阶段不要求防抖或竞态控制。",
    solutions: [
      `const input = document.querySelector('#query'), output = document.querySelector('#results');
async function search(q) {
  output.textContent = 'Loading…';
  try {
    const {items} = await window.searchProducts(q);
    if (!Array.isArray(items)) throw new Error('Invalid response');
    output.replaceChildren();
    for (const {title, price_cents} of items) {
      const row = document.createElement('div');
      row.textContent = title + ' · ' + (price_cents / 100).toFixed(2);
      output.append(row);
    }
    if (!items.length) output.textContent = 'No results';
  } catch { output.textContent = 'Search failed'; }
}
input.addEventListener('input', () => search(input.value));
search('');`,
    ],
  },
  N59: {
    code: "",
    codeLanguage: "text",
    answer:
      "在每次 input 当刻递增 generation，而不是等 300ms 计时器触发。取消旧计时器并显示当前 loading；发请求时捕获 generation，成功、错误以及 finally 中改变 UI 前均检查是否仍为最新。清空输入也要让旧请求失效，按约定查询全部商品。AbortController 可作为额外优化，但不能代替 generation 检查。",
    solutions: [
      `// render(status, items) is the safe four-state renderer from the basic search.
let generation = 0, timer;
function schedule(query) {
  const id = ++generation;
  clearTimeout(timer);
  render('loading', []);
  timer = setTimeout(async () => {
    try {
      const { items } = await window.searchProducts(query);
      if (id !== generation) return;
      if (!Array.isArray(items)) throw new Error('Invalid response');
      render(items.length ? 'results' : 'empty', items);
    } catch {
      if (id === generation) render('error', []);
    }
  }, 300);
}
input.addEventListener('input', () => schedule(input.value));
// On unmount: ++generation; clearTimeout(timer);`,
    ],
  },
  N86: {
    code: `<style>.row{height:20px;border:1px solid}</style>
<div id="box"><div class="row">A</div><div class="row">B</div><div class="row">C</div></div>
<script>
const box=document.querySelector('#box'),rows=[...box.children];
for(const row of rows)row.style.width=box.offsetWidth/2+'px';
</script>`,
  },
  E12: {
    say: "I'm not certain whether this margin will collapse. My hypothesis is that the layout creates a new formatting context. I would check the computed styles and run a minimal example.",
  },
  E13: {
    say: "The search works for success and empty results. I haven't tested out-of-order responses yet. I'd use a deterministic mock to verify that an older response cannot overwrite a newer result.",
  },
  "Q13-V1": {
    answer:
      "说清具体故障、观察证据、自己定位的根因、修改与复测；没有真实数据时不要编造指标。",
    say: "In [real project], I reproduced [observed issue]. Using [measurement], I identified [root cause]. I changed [specific code] and verified [measured or tested outcome].",
  },
  "Q13-V2": {
    answer:
      "说明歧义对交付的具体影响、你如何澄清选择与成本、最终共识和真实验收标准，而非泛泛陈述团队协作。",
    say: "The original requirement left [behavior] unclear. I presented [options and trade-offs], agreed on [decision] with the stakeholders, and verified it using [acceptance criteria].",
  },
  N42: {
    answer:
      "undefined、ReferenceError、1 2。第一次访问 var a 得到 undefined；访问 let b 触发 TDZ ReferenceError，但 catch 捕获后继续执行，最终输出 1 2。先声明初始化再访问即可。",
  },
  N71: {
    answer:
      "外框 display:flex; align-items:center（默认 flex-direction:row），保留水平左对齐。初始垂直偏移 (180−40)/2=70px；外框变高为 240px 时偏移 100px。",
  },
  N30: {
    answerMode: "code",
    answer:
      "关联可见 label 与 input（for/id），并用 type=button 的原生按钮代替 div。按钮支持可访问角色、顺序聚焦和键盘激活；role=button 或 tabindex=0 不会自动实现这些行为。",
  },
  N32: {
    answer:
      "主导航使用具名 nav；页面主要内容使用 main；有主题的结果 section 用 aria-labelledby 引用标题；只有可独立成立的商品内容才用 article，普通条目可用 ul/li。不要将所有 div 机械替换成语义元素。",
  },
};

// This is an explicit editorial patch builder; no runtime AI, no auto-publication.
// It is intentionally tied to the known reviewed source revision.
export function unslopDraft(before: Library): Patch {
  if (before.revision !== 2 || before.items.length !== 178)
    throw Error("Review baseline changed");
  const changes: Patch["changes"] = [];
  for (const { q, version } of before.items) {
    const prompt = prompts[q.id];
    const oral = oralPrompts[q.id];
    let set: Partial<Card> = {
      taskType: taskType(q),
      answerMode: answerMode(q),
    };
    if (prompt) [set.en, set.zh] = prompt;
    if (oral) [set.en, set.zh, set.answer] = oral;
    // Clear exact duplicate blocks, never remove distinct technical information.
    const norm = (s: string) =>
      s
        .trim()
        .replace(/\s+/g, " ")
        .replace(/[。.!?？]$/, "");
    for (const k of ["trap", "extra"] as const)
      if (q[k] && norm(q[k]) === norm(q.answer)) set[k] = "";
    if (q.follow && norm(q.follow) === norm(q.en)) set.follow = "";
    Object.assign(set, overrides[q.id]);
    // Avoid duplicate summary when the short answer already carries the result;
    // keep worked steps and error-specific reasons.
    if (
      q.feedback?.summary &&
      norm(set.answer ?? q.answer).includes(norm(q.feedback.summary))
    ) {
      const { summary, ...rest } = q.feedback;
      set.feedback = rest;
    }
    // Avoid boilerplate plan/instruction wording where a specific prompt replaces it.
    const normalized = Object.fromEntries(
      Object.entries(set).filter(
        ([k, v]) => JSON.stringify(v) !== JSON.stringify(q[k as keyof Card]),
      ),
    );
    const major = new Set(["Q04", "Q14-V2", "E12", "E13", "Q13-V1", "Q13-V2"]);
    changes.push({
      id: q.id,
      version,
      impact: major.has(q.id) ? "major" : "minor",
      set: normalized,
    });
  }
  for (const q of accessibilityQuestions) {
    const { id, ...set } = q;
    changes.push({ id, version: 0, impact: "major", set });
  }
  const archived = Object.keys(duplicateOf);
  const units = structuredClone(before.units);
  for (const u of units)
    for (const l of u.lessons)
      l.ids = l.ids.filter((id) => !archived.includes(id));
  // Preserve existing unit indices, lesson ordering and completion semantics;
  // put new P0 material in the first HTML/CSS unit.
  for (const [title, start, end] of [
    ["语义化页面与 Landmarks", 101, 106],
    ["Screen Reader 与名称", 107, 112],
    ["ARIA 与键盘交互", 113, 116],
    ["动态内容与无障碍实战", 117, 120],
  ] as const)
    units[0].lessons.push({
      title,
      ids: Array.from({ length: end - start + 1 }, (_, i) => "X" + (i + start)),
    });
  return {
    base: before.revision,
    reason:
      "v3.2：双维度题型、全库题干与结构审校、20 道 HTML/Accessibility 专项、重复题归档",
    changes,
    course: {
      units,
      priority: before.priority.filter((id) => !archived.includes(id)),
      phrases: before.phrases,
      archived,
    },
  };
}
