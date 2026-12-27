import type { Library, Patch } from "../contracts/bank";
import type { Entry } from "../contracts/schemas";
import type {
  SpeakingCategory,
  SpeakingQuestion,
} from "../contracts/speaking-question";
import type { TaskType } from "../contracts/question";

type Card = Entry["q"];
type Input = {
  id: string;
  category: SpeakingCategory;
  title: string;
  en: string;
  zh: string;
  say: string;
  repeat: string;
  points: string[];
  alternatives: string[];
  words: string[];
  follow: string;
  seconds: number;
  topic: string;
  task?: TaskType;
  difficulty?: "easy" | "medium" | "hard";
  refs?: string[];
};
const react = "https://react.dev/learn";
const mdn = "https://developer.mozilla.org/en-US/docs/Web";
const wai = "https://www.w3.org/WAI/ARIA/apg/";
const html = "https://html.spec.whatwg.org/multipage/";
const comm = (
  q: Omit<Input, "category" | "topic" | "seconds"> & { seconds?: number },
) =>
  ({
    category: "communication",
    topic: "Interview communication",
    seconds: 25,
    ...q,
  }) as Input;
const tech = (q: Omit<Input, "category" | "seconds"> & { seconds?: number }) =>
  ({ category: "technical", seconds: 45, ...q }) as Input;
const scenario = (
  q: Omit<Input, "category" | "seconds"> & { seconds?: number },
) => ({ category: "scenario", seconds: 75, ...q }) as Input;
const experience = (
  q: Omit<Input, "category" | "topic" | "seconds"> & { seconds?: number },
) =>
  ({
    category: "experience",
    topic: "Project experience",
    seconds: 90,
    ...q,
  }) as Input;

// Original interview drills; examples of experience are illustrative, not claims about any learner.
// Every rubric identifies independently assessable ideas, not mandatory wording.
export const speakingQuestions: Input[] = [
  comm({
    id: "E01",
    title: "澄清代码阅读输出",
    en: "The interviewer shows HTML and CSS but says only, 'What happens here?' Ask whether they want computed styles or the rendered layout, and what elements to focus on.",
    zh: "面试官只问这段 HTML/CSS 会发生什么。请用英文确认需要计算样式还是视觉布局，并确认关注哪些元素。",
    say: "Before I start, should I predict the computed styles, or describe what the page looks like after layout? Are there specific elements you want me to focus on?",
    repeat:
      "Should I predict the computed styles or describe the rendered layout?",
    points: [
      "区分 computed styles 与 rendered layout。",
      "询问具体目标元素或要输出的属性。",
      "简洁礼貌地确认而非直接猜测。",
    ],
    alternatives: [
      "可先明确自己的合理假设，再邀请面试官纠正；不必逐字使用参考句。",
    ],
    words: ["computed styles", "rendered layout", "focus on"],
    follow:
      "If the interviewer says both, how would you structure your answer?",
  }),
  comm({
    id: "E05",
    title: "确认未知 API 契约",
    en: "You are given window.searchProducts(query) without documentation. Ask about the result shape, empty searches, and rejected requests before coding.",
    zh: "window.searchProducts(query) 没有文档。编码前询问返回结构、空查询和请求失败的行为。",
    say: "Could you confirm what the promise resolves to: an array or an object with an items field? Should an empty query return all products or no products? And should I handle a rejected promise as a separate error state?",
    repeat: "Could you confirm what the promise resolves to?",
    points: [
      "询问 Promise resolve 的数据形状。",
      "询问空查询行为。",
      "明确失败或 reject 的处理。",
    ],
    alternatives: ["可要求查看一个真实响应样例，再问空输入和错误契约。"],
    words: ["resolve to", "response shape", "reject", "error state"],
    follow: "What if the API returns malformed rows?",
  }),
  comm({
    id: "E06",
    title: "十分钟 Coding 计划",
    en: "You have ten minutes to build a product search list. Tell the interviewer your implementation order and when you will verify edge cases.",
    zh: "十分钟完成商品搜索列表。用英语说明实现顺序与何时验证边界。",
    say: "I'll start with the input, API call and result rendering so we have a working vertical slice. Then I'll cover loading, empty and error states. If time allows, I'll add debounce and protect against stale responses, and verify the edge cases with a mock.",
    repeat: "I'll build a working vertical slice before adding edge cases.",
    points: [
      "先完成可工作的输入、请求、渲染闭环。",
      "补 loading、empty、error。",
      "明确后续竞态、防抖或边界测试的优先级。",
    ],
    alternatives: [
      "也可先定义小型状态机再实现 happy path；只要说明可验证的阶段和时间取舍。",
    ],
    words: ["vertical slice", "edge case", "stale response", "mock"],
    follow: "Which edge case would you prioritize if only two minutes remain?",
  }),
  comm({
    id: "E12",
    title: "不知道浏览器细节时",
    en: "You are unsure whether two vertical margins collapse in a particular layout. Respond honestly, state a testable hypothesis and explain how you would verify it.",
    zh: "不确定特定布局的两个垂直 margin 是否折叠。诚实说明不确定点、可验证假设和验证方式。",
    say: "I'm not completely sure about this layout. My first hypothesis is that the parent may establish a new formatting context, which changes margin collapsing. I'd isolate the two boxes in a minimal example and inspect their geometry in DevTools before giving a definite answer.",
    repeat: "I'd verify that hypothesis with a minimal reproducible example.",
    points: [
      "明确不确定的具体知识点，而非编造结论。",
      "提出可验证假设。",
      "说明最小复现或测量验证方式。",
    ],
    alternatives: ["可以参考适用的规范与浏览器实验；不要求假设本身最终正确。"],
    words: [
      "hypothesis",
      "formatting context",
      "margin collapsing",
      "reproduce",
    ],
    follow: "What result would disprove your hypothesis?",
  }),
  comm({
    id: "E13",
    title: "时间不足时同步风险",
    en: "The coding task is nearly over. Your search list handles success and empty results, but you haven't tested out-of-order responses. Summarize what works, the remaining risk and your next verification step.",
    zh: "编码时间快结束。成功和空结果已完成，未测乱序响应。简述现状、风险和下一验证步骤。",
    say: "The basic search works for successful and empty results. The main remaining risk is an older request overwriting a newer result. I'd test that with two controlled promises and make sure both stale successes and stale failures are ignored.",
    repeat:
      "The main remaining risk is an older request overwriting a newer result.",
    points: [
      "说明已实际完成的范围。",
      "点出乱序响应风险，不假称已测。",
      "给出下一项具体验证。",
    ],
    alternatives: [
      "可说明需要实现 request ID 并以测试证明；不必承诺剩余时间里完成。",
    ],
    words: [
      "remaining risk",
      "out-of-order",
      "controlled promise",
      "overwrite",
    ],
    follow: "What would you show the interviewer right now?",
  }),
  comm({
    id: "X201",
    title: "请面试官重复关键信息",
    en: "You heard the task but missed whether the list should update on each keystroke or only after submission. Ask for clarification without asking the interviewer to repeat everything.",
    zh: "听懂任务，但漏听列表是每次输入更新还是提交后更新。精准询问，不要求整段重说。",
    say: "Sorry, I missed one detail. Should the search results update as the user types, or only when they submit the form? I want to make sure I'm implementing the right interaction.",
    repeat:
      "Should the results update as the user types or only on submission?",
    points: [
      "明确漏听的是触发时机。",
      "提出每次输入与提交两个选项。",
      "礼貌简短确认。",
    ],
    alternatives: ["可以复述自己听到的假设并询问是否正确。"],
    words: ["as the user types", "submission", "clarify", "interaction"],
    follow: "How would you check whether debounce is expected?",
  }),
  comm({
    id: "X202",
    title: "复述需求与验收标准",
    en: "The interviewer asks for a searchable product list with a loading indicator and a no-results state. Restate the requirement and one observable acceptance criterion before coding.",
    zh: "面试官要求可搜索商品列表，含 loading 和无结果状态。编码前复述需求和一项可观察的验收标准。",
    say: "So the user types a query, I fetch matching products and show a loading state while the request is pending. If the response is empty, I'll show a clear no-results message. I'll verify that an empty result never looks like a failed request.",
    repeat:
      "I'll verify that an empty result never looks like a failed request.",
    points: [
      "复述查询→请求→结果流程。",
      "区分加载和空结果。",
      "给出明确可观察的验收行为。",
    ],
    alternatives: [
      "可选 loading 只在 pending 时可见，或无结果时隐藏旧列表等具体可验收条件。",
    ],
    words: ["acceptance criterion", "pending", "no-results state"],
    follow: "Should old results stay visible while a new request loads?",
  }),
  comm({
    id: "X203",
    title: "解释假设而不擅自决定",
    en: "The API example uses product IDs but does not say whether duplicate IDs are possible. State a reasonable assumption and ask whether deduplication is needed.",
    zh: "API 示例包含商品 ID，但没说明是否可能重复。说明合理假设并询问是否要去重。",
    say: "For now, I'll assume each product has a unique ID so I can use it as a stable key. Can you confirm that guarantee? If duplicates are possible, I'd like to know which record should win before I deduplicate.",
    repeat: "Can you confirm that each product has a unique ID?",
    points: [
      "明确唯一 ID 假设及其影响。",
      "请求确认契约。",
      "若重复，询问保留规则而不是任意处理。",
    ],
    alternatives: ["可先给出去重规则作为提议，再明确由面试官确认。"],
    words: ["stable key", "duplicate", "deduplicate", "guarantee"],
    follow: "What if IDs are unique only within a page?",
  }),
  comm({
    id: "X204",
    title: "边编码边解释思路",
    en: "You are about to use a request counter to handle a race condition. Narrate the idea in two or three sentences before writing the code.",
    zh: "准备通过请求序号解决竞态。写代码前用两三句话说明思路。",
    say: "I'll keep a monotonically increasing request ID. Each search captures its own ID, and when the promise settles I'll compare it with the latest one. That way, only the latest search can update the UI.",
    repeat: "Only the latest search should be allowed to update the UI.",
    points: [
      "描述保存递增序号及每个请求捕获序号。",
      "在异步完成时检查最新序号。",
      "说明目标是阻止旧请求更新 UI。",
    ],
    alternatives: [
      "可使用每次输入生成唯一 token 或有效性标记；要覆盖异步完成。",
    ],
    words: [
      "monotonically increasing",
      "settle",
      "race condition",
      "request ID",
    ],
    follow: "When should the ID increase if debounce is enabled?",
  }),
  comm({
    id: "X205",
    title: "对技术反馈进行澄清",
    en: "Your interviewer says, 'This effect is doing too much.' Ask what concern they mean, and suggest how you would split responsibilities without becoming defensive.",
    zh: "面试官说 Effect 承担太多职责。询问具体担忧，并提出如何拆分职责。",
    say: "Do you mean it's mixing data fetching with derived state, or that its dependencies are hard to reason about? I'd separate the external synchronization from calculations that can run during rendering. Then we can check whether each part has a clear responsibility.",
    repeat: "Do you mean the dependencies are hard to reason about?",
    points: [
      "询问具体问题而非防御性回应。",
      "区分外部同步与渲染派生计算。",
      "提出清晰的拆分或验证方式。",
    ],
    alternatives: [
      "也可以建议拆为多个独立外部同步 Effect，但要说明它们各自的原因。",
    ],
    words: [
      "responsibility",
      "derived state",
      "dependencies",
      "synchronization",
    ],
    follow: "What kinds of logic should not be in an effect?",
  }),
  comm({
    id: "X206",
    title: "解释选择中的取舍",
    en: "You could implement a feature with native DOM APIs or React. The exercise explicitly asks for native JavaScript. State your choice and the trade-off politely.",
    zh: "功能可用原生 DOM 或 React 实现，但题目明确原生 JS。礼貌说明选择与取舍。",
    say: "Since the exercise is about native JavaScript, I'll use DOM APIs and keep the state small. React would help with more complex UI composition and state updates, but adding it here would hide the browser fundamentals you're assessing.",
    repeat: "I'll use native DOM APIs because that is part of the requirement.",
    points: [
      "尊重明确的 native JS 要求。",
      "说明原生方案适合当前任务。",
      "客观描述 React 取舍，不贬低技术。",
    ],
    alternatives: ["可用小函数或模块组织 native JS 来降低复杂度。"],
    words: ["trade-off", "native DOM APIs", "composition", "fundamentals"],
    follow: "How would you structure the code if the list grows?",
  }),
  comm({
    id: "X207",
    title: "发现自己的错误后修正",
    en: "You just said that aria-hidden disables buttons, then realize that is wrong. Correct yourself, explain the distinction and describe a quick test.",
    zh: "刚误说 aria-hidden 会禁用 button，意识到错误。主动纠正、解释区别并说明快速测试。",
    say: "Let me correct that. Aria-hidden changes accessibility exposure; it does not automatically stop keyboard focus or clicks. I'd check the accessibility tree and use Tab to verify the actual behavior.",
    repeat: "Let me correct that: aria-hidden does not disable interaction.",
    points: [
      "主动明确修正错误。",
      "区分可访问性暴露与交互。",
      "提出键盘/可访问性树验证。",
    ],
    alternatives: ["可对比 inert 或 disabled，说明其不同作用。"],
    words: [
      "correct myself",
      "accessibility exposure",
      "keyboard focus",
      "interaction",
    ],
    follow: "When would you use inert instead?",
  }),

  tech({
    id: "E02",
    title: "CSS 层叠先于 Specificity",
    topic: "CSS",
    en: "Two author stylesheet declarations set the same property on the same element. What should you check before comparing selector specificity, and how do ties resolve?",
    zh: "同一元素同一属性有两条作者样式声明。比较选择器权重前检查什么？相同权重如何处理？",
    say: "First I check whether both declarations actually apply, including media conditions and cascade layers. Then I compare importance and the relevant cascade order. Specificity only decides between declarations in the same precedence group; if the remaining factors tie, source order decides.",
    repeat:
      "Specificity only decides between declarations in the same precedence group.",
    points: [
      "确认声明匹配及条件成立。",
      "检查重要性和层叠层等先于 specificity 的因素。",
      "在其他层叠因素相同情况下按 specificity 与后声明顺序。",
    ],
    alternatives: [
      "可用完整 cascade 顺序解释，并提及适用的 @scope proximity；题目不要求背所有 origin。",
    ],
    words: ["cascade layer", "specificity", "source order", "important"],
    follow: "How does !important interact with cascade layers?",
    refs: [mdn + "/CSS/CSS_cascade/Cascade"],
  }),
  tech({
    id: "E03",
    title: "Sticky 定位排查",
    topic: "CSS",
    en: "A header has position: sticky and top: 0 but never sticks in a scrollable application. What would you inspect before changing the CSS?",
    zh: "header 设置 sticky 和 top:0，却始终不吸顶。改 CSS 前检查哪些项？",
    say: "I'd identify the nearest ancestor with a scrolling mechanism and inspect its overflow and scroll range. Then I'd check whether the sticky element has room to move within its containing block, including its own height and the parent's height. I would reproduce the scroll in DevTools before changing the layout.",
    repeat:
      "I'd inspect the scroll container and the available sticky travel distance.",
    points: [
      "识别最近建立滚动机制的祖先及 overflow。",
      "检查滚动范围、包含块与元素空间。",
      "验证实际滚动行为而非盲改 position。",
    ],
    alternatives: ["可检查 flex/grid stretch 或祖先高度限制作为具体原因。"],
    words: ["scroll container", "containing block", "overflow", "sticky"],
    follow: "What if an ancestor has overflow: hidden?",
    refs: [mdn + "/CSS/position"],
  }),
  tech({
    id: "E04",
    title: "继承与直接声明",
    topic: "CSS",
    en: "A parent has color: red !important. Its child has color: blue in a normal declaration that applies directly. Why is the child's computed color blue?",
    zh: "父元素 color:red!important，子元素有直接生效的普通 color:blue。为什么子元素计算值是蓝色？",
    say: "The parent's important declaration wins on the parent, not on the child. The child already has its own specified color, so it doesn't need to inherit the parent's computed value. Importance does not travel through inheritance.",
    repeat: "Importance does not travel through inheritance.",
    points: [
      "父元素的声明在父元素上参与层叠。",
      "子元素直接指定 color，不走默认继承。",
      "说明 !important 不随继承传播。",
    ],
    alternatives: ["可以通过删除子声明后继承 red 的对照案例解释。"],
    words: ["inheritance", "computed value", "specified value", "declaration"],
    follow: "What if the child explicitly sets color: inherit?",
    refs: [mdn + "/CSS/inheritance"],
  }),
  tech({
    id: "E07",
    title: "await 与 callback 契约",
    topic: "JavaScript",
    en: "A legacy function registers a callback and returns undefined immediately. Why doesn't await legacy(callback) wait for the result, and how would you adapt an error-first callback?",
    zh: "旧函数注册回调并立即返回 undefined。为什么 await legacy(callback) 不等待回调结果？如何封装 error-first 回调？",
    say: "Await works on the returned value or promise. In this case it receives undefined, so the continuation resumes without waiting for the later callback. I would wrap the operation in a promise and call resolve or reject inside the error-first callback.",
    repeat:
      "Await waits for the returned promise, not for an unrelated callback.",
    points: [
      "await 基于函数返回值而非注册的回调。",
      "undefined 不表示回调完成；await continuation 仍异步恢复。",
      "用 Promise 在回调成功/错误时 resolve/reject。",
    ],
    alternatives: ["可提到 promisify 或原生 Promise API；需考虑错误分支。"],
    words: ["error-first callback", "continuation", "resolve", "reject"],
    follow: "What if the callback fires twice?",
    refs: [mdn + "/JavaScript/Reference/Operators/await"],
  }),
  tech({
    id: "E08",
    title: "防抖与竞态不同",
    topic: "JavaScript",
    en: "Does trailing debounce guarantee results arrive in the order users type? Explain why and name a correctness mechanism.",
    zh: "尾部防抖是否保证结果按输入顺序返回？解释原因并给出正确性机制。",
    say: "No. Debounce delays or reduces requests, but requests that have already started can finish in any order. I would invalidate older requests using a generation token, or cancel them where supported and still verify that the response belongs to the latest query.",
    repeat:
      "Debounce reduces request frequency; it does not guarantee response order.",
    points: [
      "说明防抖只调节执行频率。",
      "已发请求仍可能乱序完成。",
      "给出有效的 latest-only 检查或取消与校验。",
    ],
    alternatives: [
      "可利用请求库的查询 identity 和渲染当前 query 的数据；需证明旧结果不能覆盖。",
    ],
    words: [
      "trailing debounce",
      "generation token",
      "out of order",
      "invalidate",
    ],
    follow: "Why must the token change before a pending debounce timer fires?",
  }),
  tech({
    id: "E09",
    title: "ABA 请求竞态",
    topic: "JavaScript",
    en: "Search A starts, then B, then A again. Why can checking only returnedQuery === currentQuery accept the wrong response?",
    zh: "先请求 A，再 B，再 A。为何只比较响应查询与当前查询可能接受旧响应？",
    say: "The first and third searches have the same text but represent different request generations. If the first A finishes last, a string comparison still accepts it. I would associate a unique sequence with each input change and accept only the response for the latest sequence.",
    repeat:
      "The same query text can belong to two different request generations.",
    points: [
      "两次 A 属于不同请求。",
      "旧 A 通过 query equality 检查。",
      "以唯一 generation 或请求身份判定。",
    ],
    alternatives: [
      "可用符号 token 或独立 AbortController 加完成守卫，但不能仅比较字符串。",
    ],
    words: ["request generation", "sequence", "identity", "stale response"],
    follow: "How would you test A → B → A deterministically?",
  }),
  tech({
    id: "E11",
    title: "安全渲染 API 文本",
    topic: "Security",
    en: "A product name from an API contains characters like < and >. How would you render it in native JavaScript without interpreting it as HTML?",
    zh: "API 商品名含 <、> 等字符。原生 JS 如何安全渲染为文本而不是 HTML？",
    say: "I would create the necessary DOM elements and assign the product name with textContent. That treats the value as text rather than parsing it as markup. If the product specifically supports rich HTML, I'd use a well-maintained sanitizer and a narrowly defined policy instead.",
    repeat: "I treat untrusted API values as text, not as markup.",
    points: [
      "使用 textContent 或文本节点渲染不可信字符串。",
      "说明 innerHTML 解析可能引入 XSS。",
      "若确需 HTML，使用可信 sanitizer 与限制策略。",
    ],
    alternatives: [
      "可用 React 默认文本插值解释，但原生题需给出 DOM 文本机制。",
    ],
    words: ["untrusted data", "textContent", "markup", "sanitize"],
    follow: "Does textContent also make an arbitrary href safe?",
    refs: [mdn + "/API/Node/textContent"],
  }),
  tech({
    id: "X208",
    title: "盒模型与 border-box",
    topic: "CSS",
    en: "A div has width: 200px, horizontal padding of 20px on each side, and a 5px border on each side. Explain its border-box width under content-box and border-box.",
    zh: "div 宽 200px，每侧水平 padding 20px、border 5px。解释两种 box-sizing 的边框盒宽度。",
    say: "With content-box, the declared width is the content width, so the border box is 200 plus 40 plus 10, or 250 pixels. With border-box, 200 already includes padding and borders, leaving 150 pixels for content. Margins are outside both.",
    repeat: "Border-box includes padding and borders in the declared width.",
    points: [
      "content-box 边框盒为 250px。",
      "border-box 边框盒为 200px，内容为 150px。",
      "margin 在盒宽之外。",
    ],
    alternatives: ["可以画 mental box 或用算式解释；数值与单位需正确。"],
    words: ["content box", "padding", "border box", "margin"],
    follow:
      "What does getBoundingClientRect().width return with no transforms?",
    refs: [mdn + "/CSS/box-sizing"],
  }),
  tech({
    id: "X209",
    title: "Flex 子项为什么溢出",
    topic: "CSS",
    en: "A flex item contains a long unbreakable label and refuses to shrink, even with flex-shrink: 1. Explain the likely cause and a targeted fix.",
    zh: "flex 子项含不可换行长文本，即使 flex-shrink:1 仍溢出。解释可能原因与针对性修复。",
    say: "A flex item can have an automatic minimum size based on its content. Flex-shrink does not override that minimum. I'd try min-width: 0 on the relevant item, then choose an appropriate wrapping or truncation policy and test the layout at narrow widths.",
    repeat: "Flex-shrink does not override the item's automatic minimum size.",
    points: [
      "指出 automatic minimum/min-content 尺寸。",
      "解释 flex-shrink 受最小宽度约束。",
      "min-width:0 加合适文本换行/截断。",
    ],
    alternatives: [
      "可用 overflow-wrap:anywhere 改变最小内容尺寸，需说明条件。",
    ],
    words: ["flex item", "min-content", "shrink", "truncate"],
    follow: "How does this differ for a column flex container?",
    refs: [mdn + "/CSS/min-width"],
  }),
  tech({
    id: "X210",
    title: "button 与 a 的语义",
    topic: "HTML & Accessibility",
    en: "When should a UI use a native button instead of an anchor? Explain semantics, keyboard interaction and what to do for a link styled like a button.",
    zh: "何时使用原生 button 而非 a？解释语义、键盘操作及按钮外观的链接。",
    say: "I use a link for navigation to a real destination and a button for an action, such as opening a dialog or submitting a form. The native elements provide their expected roles and keyboard behavior. If a link needs button-like styling, I keep it as a link with an href.",
    repeat: "Links navigate to destinations; buttons perform actions.",
    points: [
      "导航使用有 href 的链接，动作使用按钮。",
      "两者原生语义与键盘行为不同。",
      "外观不决定元素；按钮样式链接仍保持 href。",
    ],
    alternatives: [
      "可举路由链接与打开弹窗的例子，或解释 type=button 防止提交。",
    ],
    words: [
      "native semantics",
      "navigation",
      "keyboard activation",
      "destination",
    ],
    follow: "Why is role=button on a div not enough?",
    refs: [html + "forms.html", wai + "patterns/button/"],
  }),
  tech({
    id: "X211",
    title: "Screen Reader 如何导航页面",
    topic: "HTML & Accessibility",
    en: "Explain why semantic main, nav and headings help screen reader users beyond simply reading visible text.",
    zh: "解释 main、nav 和 heading 为何能帮助屏幕阅读器用户，而不仅是读可见文本。",
    say: "Browsers expose an accessibility tree with roles, names, states and relationships. Screen readers can use landmarks and headings as navigation shortcuts, so a user can jump directly to the main content or a section. Visual styling alone does not create those semantics.",
    repeat: "Landmarks and headings let users navigate beyond linear reading.",
    points: [
      "提到 accessibility tree 或平台无障碍 API。",
      "地标和标题支持跳转导航。",
      "CSS 外观不能代替语义；使用原生元素。",
    ],
    alternatives: [
      "可举跳过导航、heading list、landmark rotor 等例子，不要求特定阅读器快捷键。",
    ],
    words: [
      "accessibility tree",
      "landmark",
      "heading hierarchy",
      "screen reader",
    ],
    follow: "When does a section become a named region?",
    refs: [wai + "practices/landmark-regions/"],
  }),
  tech({
    id: "X212",
    title: "JS 微任务与任务",
    topic: "JavaScript",
    en: "A synchronous script logs A, schedules a zero-delay timeout logging B, queues a resolved promise reaction logging C, then logs D. Explain the order and why.",
    zh: "同步脚本 log A，零延时 timeout log B，已 resolve Promise 回调 log C，最后 log D。解释顺序。",
    say: "The output is A, D, C, B. The current script runs to completion first. At the microtask checkpoint, the promise reaction runs before the event loop selects the next task, so the timeout callback runs later even though its delay is zero.",
    repeat:
      "The promise reaction runs at the microtask checkpoint before the next task.",
    points: [
      "输出 A D C B。",
      "同步代码 run to completion。",
      "Promise reaction 为微任务，timeout 为后续任务。",
    ],
    alternatives: [
      "可以用 call stack 与 microtask queue 解释，不要求术语 macrotask。",
    ],
    words: ["microtask", "task", "event loop", "run to completion"],
    follow: "What if a microtask enqueues another microtask?",
    refs: [html + "webappapis.html#event-loops"],
  }),
  tech({
    id: "X213",
    title: "闭包与循环变量",
    topic: "JavaScript",
    en: "Three callbacks are created in a for loop using var i and run after the loop. Why might all log 3, and what changes with let?",
    zh: "for(var i=0;i<3;i++) 内创建三个回调，循环结束后执行。为何可能都 log 3？let 有何不同？",
    say: "With var there is one function-scoped binding for i. Each callback closes over that binding, and when they run it has already reached three. A for loop with let creates a fresh per-iteration binding, so each callback observes its own value: zero, one or two.",
    repeat: "Let creates a fresh binding for each iteration of a for loop.",
    points: [
      "var 的单个共享 binding。",
      "延迟回调读取循环结束后的 3。",
      "let 的 per-iteration binding 保留 0、1、2。",
    ],
    alternatives: ["可用 IIFE、函数参数或 forEach 创建新的绑定来解决。"],
    words: ["closure", "binding", "function scope", "per-iteration"],
    follow: "Does let automatically solve all stale closure problems?",
    refs: [mdn + "/JavaScript/Closures"],
  }),
  tech({
    id: "X214",
    title: "fetch 的 HTTP 错误",
    topic: "JavaScript",
    en: "You await fetch('/api/products') and the server returns HTTP 500. Does fetch normally reject solely for that status? How do you distinguish network, HTTP and parsing errors?",
    zh: "await fetch 后服务器返回 HTTP 500。仅因该状态是否 reject？如何区分网络、HTTP、解析错误？",
    say: "Fetch normally resolves to a Response even for HTTP 500. I check response.ok or the status before parsing the body. A network or abort failure may reject the fetch promise, and parsing JSON can reject separately, so I handle those failures explicitly.",
    repeat:
      "Fetch can resolve successfully even when the HTTP status is an error.",
    points: [
      "仅 500 不让 fetch 自动 reject。",
      "检查 response.ok/status。",
      "区分网络/abort 和解析失败。",
    ],
    alternatives: [
      "可用自定义 HTTP error 类型或封装请求层，只要保留实际错误分类。",
    ],
    words: ["HTTP status", "response.ok", "network failure", "parse"],
    follow: "How would you treat 404 versus an empty successful response?",
    refs: [mdn + "/API/Fetch_API/Using_Fetch"],
  }),
  tech({
    id: "X215",
    title: "事件委托与动态列表",
    topic: "JavaScript",
    en: "A list adds rows after API calls. How would you handle clicks on delete buttons without registering a separate listener for every row?",
    zh: "列表从 API 动态添加行。如何处理每个删除按钮而不逐行注册监听器？",
    say: "I'd attach one click listener to the list container and use event.target.closest to find a delete control. I would verify the matched element belongs to this list, read a stable product ID and dispatch the action. Event bubbling means newly added rows work without extra listeners.",
    repeat: "Event delegation uses one listener on a stable ancestor.",
    points: [
      "使用祖先 click 监听与事件冒泡。",
      "closest 或等价方式匹配实际按钮并限制容器范围。",
      "使用稳定 ID，动态行不需新监听。",
    ],
    alternatives: [
      "可使用 data-action / data-id；处理非 Element target 或 stopPropagation 边界是加分。",
    ],
    words: ["event delegation", "bubbling", "closest", "stable ID"],
    follow: "What if a nested icon receives the original click?",
    refs: [mdn + "/API/Event/target"],
  }),
  tech({
    id: "X216",
    title: "React State 与 props",
    topic: "React",
    en: "A child renders a value passed from its parent and also lets the user edit it. Explain the difference between props and state, and how you would choose controlled vs local state.",
    zh: "子组件接收父值并可编辑。解释 props 与 state，以及受控和本地状态如何选择。",
    say: "Props are inputs from the parent; a component should not mutate them. State is owned by a component and changes through its setter, causing React to schedule an update. If the parent needs to coordinate the value, I keep it controlled with a value and a change callback; truly local UI state can stay in the child.",
    repeat:
      "Props are inputs, while state is owned and updated by a component.",
    points: [
      "props 只读输入，state 属于拥有它的组件。",
      "通过 setter 触发 React 更新，不直接修改。",
      "需要共享/协调时受控，局部 UI 可本地。",
    ],
    alternatives: [
      "可用 lifting state up 或区分 defaults 与 controlled value 举例。",
    ],
    words: [
      "controlled component",
      "state ownership",
      "change callback",
      "lift state up",
    ],
    follow: "Why is copying a prop into local state usually risky?",
    refs: [react + "/sharing-state-between-components"],
  }),
  tech({
    id: "X217",
    title: "React 批处理与函数式更新",
    topic: "React",
    en: "A click handler calls setCount(count + 1) twice in one event. Why might the count increase by only one? What is the correct way to increment twice?",
    zh: "一次 click 中连续 setCount(count+1) 两次，为何可能只加 1？怎样正确加 2？",
    say: "The handler sees the state snapshot from its render, so both expressions calculate the same next value. React can batch the updates. I'd call setCount(c => c + 1) twice, which queues two updater functions that operate on the preceding queued state.",
    repeat: "Both expressions read the same render snapshot.",
    points: [
      "一次 render 的 count 是快照。",
      "两次替换为同一值，批处理后只增加 1。",
      "两个函数式 updater 依次计算，增加 2。",
    ],
    alternatives: ["如果明确只需增加 2，可单次 setCount(c=>c+2)。"],
    words: ["state snapshot", "batching", "updater function", "queue"],
    follow: "Why shouldn't an updater function contain side effects?",
    refs: [react + "/queueing-a-series-of-state-updates"],
  }),
  tech({
    id: "X218",
    title: "useEffect 的依赖与清理",
    topic: "React",
    en: "An effect subscribes to a WebSocket room identified by roomId. What should happen when roomId changes or the component unmounts?",
    zh: "Effect 订阅由 roomId 标识的 WebSocket 房间。roomId 改变或卸载时应发生什么？",
    say: "The effect synchronizes the component with an external connection. Its dependency list includes roomId and other reactive values it uses. React cleans up the previous subscription before setting up the new one, and cleans up on unmount. The cleanup must close the connection it created, not an unrelated current room.",
    repeat: "Cleanup should release the exact resource created by that effect.",
    points: [
      "Effect 用于外部同步，正确声明 reactive 依赖。",
      "roomId 变化先清旧订阅再订新。",
      "卸载清理，cleanup 释放对应实例。",
    ],
    alternatives: [
      "可使用 custom hook 封装连接；也可区分开发 StrictMode 的额外检查。",
    ],
    words: ["dependency", "subscription", "cleanup", "external system"],
    follow: "What is the extra development StrictMode setup-cleanup cycle for?",
    refs: [react + "/synchronizing-with-effects"],
  }),
  tech({
    id: "X219",
    title: "何时使用 TanStack Query",
    topic: "React & API",
    en: "A React page loads products from an API and also tracks a local filter-panel toggle. Explain which state belongs in a server-state query cache and which belongs in local UI state.",
    zh: "React 页加载 API 商品并跟踪本地筛选面板开关。说明服务端查询缓存与本地 UI state 的分工。",
    say: "Products are server state. I'd use a query keyed by the parameters to manage fetching, caching, stale data and invalidation. The filter panel's open state is a local UI concern, so useState is enough unless other components actually need to coordinate it.",
    repeat:
      "Server state has a remote owner; a panel toggle is local UI state.",
    points: [
      "区分远端所有权与本地 UI。",
      "查询 key 与参数匹配，说明缓存/失效职责。",
      "面板开关保持局部，避免无谓全局化。",
    ],
    alternatives: [
      "也可使用另一 server-state 缓存工具或路由 query loader，只需说明生命周期。",
    ],
    words: ["server state", "query key", "invalidation", "local UI state"],
    follow: "When should the search query be included in a query key?",
    refs: ["https://tanstack.com/query/latest/docs/framework/react/overview"],
  }),
  tech({
    id: "X220",
    title: "Suspense 与局部加载",
    topic: "React",
    en: "A dashboard has navigation, a product list and a slow statistics panel. Explain why you might place Suspense boundaries around separate regions instead of hiding the whole page.",
    zh: "Dashboard 有导航、商品列表和慢统计区。为何可分区域 Suspense，而非整页隐藏？",
    say: "Suspense shows the nearest boundary's fallback when a descendant suspends. I'd keep the navigation and already useful content visible, and place boundaries around independently loading regions. I'd also handle errors separately and check that the fallback does not cause layout shifts. Ordinary fetching in an effect does not automatically activate Suspense.",
    repeat:
      "A local Suspense boundary keeps unrelated parts of the page usable.",
    points: [
      "Suspense 最近边界 fallback 的行为。",
      "按独立区域划分，导航与可用内容不被遮挡。",
      "注意错误边界与稳定 skeleton；并非任意 effect fetch 都触发。",
    ],
    alternatives: [
      "可说明需要协调的内容使用共同边界、并行预取或避免 waterfall。",
    ],
    words: ["Suspense boundary", "fallback", "layout shift", "waterfall"],
    follow: "How would you prevent sequential loading of independent queries?",
    refs: ["https://react.dev/reference/react/Suspense"],
  }),
  tech({
    id: "X221",
    title: "渲染性能：Layout 与 Paint",
    topic: "Browser",
    en: "A scroll handler repeatedly reads offsetWidth and writes style.width for many rows. Explain the performance risk and how you would investigate it.",
    zh: "滚动处理器反复读 offsetWidth 再写 style.width。解释性能风险及验证方法。",
    say: "A style write can invalidate layout, and the next geometry read may force the browser to calculate it synchronously. Repeating that pattern can cause layout thrashing. I'd batch reads before writes, reduce work in the scroll handler and compare a Performance recording before and after.",
    repeat: "Batch geometry reads before style writes to reduce forced layout.",
    points: [
      "写样式可能使布局无效，后续几何读可能同步强制布局。",
      "读写交替可能造成 thrashing，而非保证每次发生。",
      "批量读取/写入并以 Performance 记录验证。",
    ],
    alternatives: [
      "可减少 DOM、在 rAF 中安排工作；但单用 rAF 不消除交替读写。",
    ],
    words: [
      "forced layout",
      "layout thrashing",
      "geometry read",
      "performance trace",
    ],
    follow: "Does changing transform always avoid paint?",
    refs: [mdn + "/Performance"],
  }),

  scenario({
    id: "E10",
    title: "用确定性 Mock 复现乱序",
    topic: "API Debug",
    task: "debug",
    en: "A search occasionally shows results for an old query. Describe how you would reproduce it deterministically, isolate the cause and verify the fix.",
    zh: "搜索偶尔显示旧查询结果。说明如何确定性复现、定位原因及验证修复。",
    say: "I'd replace the API with two controlled promises. Start a search for A, then B, resolve B first and check its results, then resolve A and confirm B remains visible. I would also reject A in a second test to make sure a stale error or finally block cannot change the latest state. That isolates the race without relying on random network timing.",
    repeat: "Resolve the newer request first, then the older one.",
    points: [
      "用可控 Promise 构造 A、B 请求。",
      "明确 B 先完成、A 后完成的可观察断言。",
      "测试旧失败或旧 loading 更新。",
      "说明通过 request identity 守卫等方案修复并复测。",
    ],
    alternatives: [
      "可用 fake timers + deferred mock、网络拦截的可控响应；不要求 setTimeout 真等。",
    ],
    words: [
      "deterministic mock",
      "deferred promise",
      "stale error",
      "assertion",
    ],
    follow:
      "How would you test a response that arrives during the debounce window?",
  }),
  scenario({
    id: "X120",
    title: "SPA 路由焦点与 Screen Reader",
    topic: "HTML & Accessibility",
    task: "system-design",
    en: "An SPA keeps its header while changing routes. Design navigation that works for keyboard and screen reader users. Explain what changes on navigation and what should remain stable during local filtering.",
    zh: "SPA 保留 header 并切换路由。设计键盘和屏幕阅读器友好的导航，区分路由切换与局部筛选。",
    say: "I would provide a visible-on-focus skip link and a single active main landmark with a clear heading structure. On meaningful route navigation I update the document title and move focus to an appropriate heading or main container if needed. During local filtering I preserve input focus and announce a concise status update instead. Finally, I'd verify keyboard navigation, the accessibility tree and a real screen reader.",
    repeat: "Move focus on meaningful navigation, not on every local update.",
    points: [
      "skip link、一个有效 main、合理 heading。",
      "路由变化更新 title，合适时程序聚焦标题或 main。",
      "筛选保留输入焦点，适时 status。",
      "键盘与实际辅助技术验证。",
    ],
    alternatives: ["可采用框架路由焦点管理与路由公告；须避免局部刷新抢焦点。"],
    words: ["skip link", "landmark", "focus management", "live region"],
    follow:
      "What should happen when a back navigation restores the user's position?",
    refs: [wai + "practices/landmark-regions/"],
  }),
  scenario({
    id: "X222",
    title: "原生商品搜索状态设计",
    topic: "API Integration",
    task: "coding",
    en: "Design a small vanilla JavaScript product-search page. The API returns a promise resolving to {items: [{id, title, price_cents}]}. Empty queries return all products. Describe events, states, validation and safe rendering.",
    zh: "设计原生 JS 商品搜索，API 返回 Promise<{items:[{id,title,price_cents}]}>，空查询返回全部。说明事件、状态、校验和安全渲染。",
    say: "I'd listen for the input event and run an initial empty search. Each request sets loading, then validates that the response contains an items array. On success I render rows using DOM elements and textContent; an empty array gets a distinct empty state, and a rejected or malformed response gets an error state. I would add a generation guard so old requests cannot overwrite newer results, and test all four states with controlled responses.",
    repeat: "I keep loading, success, empty and error as distinct UI states.",
    points: [
      "input 与初始空查询。",
      "Loading、results、empty、error 四态与 envelope 校验。",
      "安全 DOM 文本渲染。",
      "最新请求守卫及确定性测试。",
    ],
    alternatives: [
      "可用状态机或单一 render 函数；允许先基础后竞态的阶段实现。",
    ],
    words: [
      "response envelope",
      "loading state",
      "safe rendering",
      "generation guard",
    ],
    follow: "How would you extend that with a 300ms debounce?",
  }),
  scenario({
    id: "X223",
    title: "防抖窗口中的旧结果",
    topic: "API Debug",
    task: "debug",
    en: "A slow request for p is in flight. The user types pen, starting a 300ms debounce timer, and p resolves before the new request starts. Explain how to prevent any stale update.",
    zh: "p 慢请求未完成，用户输入 pen 开始 300ms 防抖，p 在新请求发出前返回。如何避免任何旧更新？",
    say: "I invalidate the old generation at the input event, not when the debounce timer eventually fires. I clear the previous timer and schedule the new query with its captured generation. Every success, failure and loading update checks that it still belongs to the latest input. Cancellation can save work, but the generation guard ensures correctness even if the request cannot be canceled.",
    repeat: "Invalidate the previous generation when the input changes.",
    points: [
      "每次 input 立即递增/作废 token。",
      "清理并重新安排尾部计时器。",
      "成功、错误、cleanup/loading 各路径检查身份。",
      "取消是优化，不能代替正确性守卫。",
    ],
    alternatives: [
      "可以使用 switchMap 等 latest-only 流，但必须在 debounce 前失效旧流。",
    ],
    words: ["debounce window", "invalidate", "generation", "cancellation"],
    follow: "What happens when the user clears the input?",
  }),
  scenario({
    id: "X224",
    title: "React 搜索 Effect 竞态",
    topic: "React Debug",
    task: "debug",
    en: "A React component fetches whenever search changes. An older response sometimes overrides newer results; the component may also unmount. Walk through your fix and tests.",
    zh: "React 搜索组件随 search 请求，旧响应可能覆盖新响应，组件还可能卸载。说明修复和测试。",
    say: "I'd reproduce it with deferred promises before changing the implementation. In an effect-based version, the cleanup invalidates that effect's request and aborts it if supported. Success and error handlers check that the request is still active before changing state. On unmount the same cleanup runs. I'd also consider a query library keyed by search, and test reversed completion and unmount behavior.",
    repeat: "The cleanup invalidates the request created by that effect.",
    points: [
      "可控复现和乱序/卸载测试。",
      "依赖变化 cleanup 使旧流程失效，必要时 abort。",
      "成功和错误都 guarded。",
      "正确处理当前查询与组件生命周期。",
    ],
    alternatives: [
      "TanStack Query 按 query key 渲染当前结果并利用 AbortSignal；要说明其行为而非只说库名。",
    ],
    words: ["effect cleanup", "abort signal", "deferred promise", "query key"],
    follow: "What if the API client does not honor AbortSignal?",
    refs: [react + "/synchronizing-with-effects"],
  }),
  scenario({
    id: "X225",
    title: "性能问题：先定位再 Memo",
    topic: "React Performance",
    task: "debug",
    en: "Typing into a filter causes a React dashboard with 500 rows to feel sluggish. Explain how you would distinguish expensive rendering from network or browser work and choose a fix.",
    zh: "500 行 React dashboard 输入筛选卡顿。说明如何区分昂贵渲染、网络与浏览器工作并选修复。",
    say: "First I'd reproduce the same interaction with a fixed dataset and record both React Profiler and browser Performance traces. If most rows rerender for unrelated input state, I'd move that state closer to where it's used or stabilize props for expensive rows. If filtering itself is costly, virtualization, deferred rendering or reducing work may be more appropriate. I'd compare the same interaction again rather than assume memo is always faster.",
    repeat: "Measure the bottleneck before choosing a memoization strategy.",
    points: [
      "固定场景，用 Profiler 与浏览器 timing 区分原因。",
      "提出有条件的状态下移/memo/稳定 props。",
      "大量列表或昂贵计算考虑虚拟化、减少/延后工作。",
      "同场景复测，不随意声称提升。",
    ],
    alternatives: [
      "可用分页面、服务端过滤或 worker 处理计算，需与实测瓶颈匹配。",
    ],
    words: ["profiler", "bottleneck", "memoization", "virtualization"],
    follow: "When would memoized rows still render on every search?",
    refs: ["https://react.dev/reference/react/Profiler"],
  }),
  scenario({
    id: "X226",
    title: "可访问筛选弹窗设计",
    topic: "HTML & Accessibility",
    task: "system-design",
    en: "A filter dialog opens from a button on a product page. Describe semantics, initial focus, keyboard containment, dismissal and returning focus.",
    zh: "商品页按钮打开筛选弹窗。说明语义、初始焦点、键盘约束、关闭及焦点恢复。",
    say: "I would prefer a native dialog opened with showModal and give it a meaningful accessible name. When it opens, focus moves to a suitable element inside; Tab navigation stays within the modal interaction, with a visible close button and Escape support. On close, focus returns to the opener unless it no longer exists. I would test with the keyboard and a screen reader, including the background being non-interactive.",
    repeat: "Restore focus to the dialog opener when the modal closes.",
    points: [
      "具名 modal/dialog，优先原生 showModal。",
      "有合适初始焦点，不能进入背景控件。",
      "可见关闭按钮、Escape、合理恢复焦点。",
      "键盘/屏幕阅读器测试。",
    ],
    alternatives: [
      "自定义对话框可用 role=dialog、aria-modal 与完整焦点/背景管理，不能只设 ARIA。",
    ],
    words: [
      "modal dialog",
      "accessible name",
      "initial focus",
      "focus restoration",
    ],
    follow:
      "Where should initial focus go in a dialog containing long explanatory content?",
    refs: [wai + "patterns/dialog-modal/"],
  }),
  scenario({
    id: "X227",
    title: "REST 分页与缓存策略",
    topic: "API System Design",
    task: "system-design",
    en: "A product list has search, sorting and pagination on the server. Explain how you would structure request parameters, cache keys and behavior when filters change.",
    zh: "服务端商品列表包含搜索、排序和分页。说明请求参数、缓存 key 及筛选改变行为。",
    say: "I'd make the query, sort order, page or cursor and page size explicit in the request contract. Those parameters also form the cache key, so different result sets don't overwrite each other. When search or sort changes, I reset pagination and request the new key. I would define loading and previous-data behavior deliberately and handle errors without mixing results from different filters.",
    repeat: "The cache key must represent the identity of the server query.",
    points: [
      "明确 query/sort/page 或 cursor 等参数。",
      "缓存 key 包含改变结果的参数。",
      "筛选变更重置分页；不混合结果。",
      "说明加载/错误与可验证行为。",
    ],
    alternatives: [
      "可使用 cursor pagination 或 offset，结合稳定排序及数据特性说明取舍。",
    ],
    words: ["pagination", "cursor", "cache key", "stable sort"],
    follow: "What if a product is deleted while the user is on the last page?",
  }),
  scenario({
    id: "X228",
    title: "设计独立 API 测试策略",
    topic: "Testing",
    task: "system-design",
    en: "You're reviewing a small API search feature before release. Describe a test strategy covering success, empty, reject, out-of-order results, and unsafe-looking product names.",
    zh: "上线前审查 API 搜索功能。设计测试覆盖成功、空、reject、乱序响应和含 HTML 字符的名称。",
    say: "I'd separate response normalization and rendering from request orchestration so the pure parts can be unit tested. Integration tests use a fake API for success, empty and rejected promises, plus controlled completion order. A browser test types a query, confirms the visible states, and checks that a product name containing HTML-like characters is displayed as text. I'd make the expected state explicit in every assertion.",
    repeat:
      "Use controlled promises to test request ordering without real network timing.",
    points: [
      "将纯逻辑与异步交互分开测试。",
      "覆盖成功/空/reject 与真实可观察 UI 状态。",
      "确定性乱序测试。",
      "验证不可信名称按文本渲染。",
    ],
    alternatives: [
      "可用 Vitest + Playwright、DOM Testing Library 或等价工具，不以具体工具名评分。",
    ],
    words: ["unit test", "integration test", "assertion", "controlled promise"],
    follow: "Which test would you write first if only one can be added?",
  }),
  scenario({
    id: "X229",
    title: "首屏加载与缓存排查",
    topic: "Web Performance",
    task: "debug",
    en: "A static React frontend talks to a serverless API. The first page feels slow, but repeat visits are faster. Describe how you would diagnose whether the bottleneck is assets, API latency, or a request waterfall.",
    zh: "静态 React 前端对接 serverless API，首屏慢、重复访问快。如何区分资源、API 延迟与请求瀑布？",
    say: "I'd record cold and warm loads with cache settings controlled, using Network timings and Performance traces. I would inspect bundle size, request start times, API server timing and render milestones. If independent requests are sequential, I'd start them in parallel and keep the page shell available with local loading boundaries. Then I'd repeat the same cold-load measurements and check the trade-off in bytes and requests.",
    repeat: "Compare cold and warm loads with the same measurement conditions.",
    points: [
      "控制缓存与冷/热访问实验。",
      "测资源请求、API 响应、render timing 并区分瓶颈。",
      "独立请求并行或局部边界改善感知；视实测优化。",
      "复测相同条件及成本。",
    ],
    alternatives: [
      "可使用 Web Vitals、Server-Timing、分布式 tracing；不要求固定指标数值。",
    ],
    words: ["cold load", "waterfall", "render milestone", "server timing"],
    follow:
      "How would you distinguish API cold starts from poor client caching?",
  }),

  experience({
    id: "Q13",
    title: "两分钟自我介绍与贡献",
    en: "Introduce yourself in under two minutes for a senior frontend role. Describe your scope, one technical decision you personally owned, its trade-off and how you verified the result.",
    zh: "两分钟内进行高级前端英文自我介绍：经验范围、自己负责的技术决策、取舍与验证。",
    say: "I'm a frontend engineer with full-stack delivery experience. In one example, I owned a search interface and the API integration behind it. I separated the local UI state from the server data and used request identities to prevent older results overwriting newer ones. That added a little bookkeeping, but made the behavior predictable. I verified it with controlled requests covering success, failure and reverse completion order.",
    repeat:
      "I'd focus on what I personally owned and how I verified the result.",
    points: [
      "简洁概括真实角色和相关能力。",
      "具体说明本人负责的功能或决策。",
      "解释一项技术取舍。",
      "提供真实验证或承认未测量，不编造数字。",
    ],
    alternatives: [
      "可按 present–past–fit 或简化 STAR 组织；没有指标时提供真实验收/测试证据。",
    ],
    words: [
      "personally owned",
      "technical decision",
      "trade-off",
      "acceptance evidence",
    ],
    follow:
      "What would you do differently if you had to make that decision again?",
    seconds: 120,
  }),
  experience({
    id: "Q13-V1",
    title: "项目性能问题与技术证据",
    en: "Tell me about a real performance or correctness issue you personally diagnosed. What did you observe, how did you identify the cause, what did you change, and how did you verify it?",
    zh: "讲一个真实、由你亲自定位的性能或正确性问题：现象、定位依据、修改、验证。",
    say: "In one dashboard, editing a filter felt slow even when the displayed rows did not change. I reproduced the interaction with fixed data and used React Profiler to see which rows rerendered. I moved unrelated input state closer to the filter and kept row props stable. I repeated the same interaction in the profiler and checked that unchanged rows no longer rerendered unnecessarily.",
    repeat: "The evidence should explain why I chose that particular fix.",
    points: [
      "真实且具体的故障或现象。",
      "本人调查动作和定位证据。",
      "明确根因及针对性修改。",
      "真实复测或验证证据。",
    ],
    alternatives: [
      "可讲 race condition、内存泄漏或慢渲染；没有量化数据也可报告可复现结果。",
    ],
    words: ["reproduce", "root cause", "profiler", "verification"],
    follow: "How did you rule out the other possible causes?",
  }),
  experience({
    id: "Q13-V2",
    title: "需求歧义与协作取舍",
    en: "Describe a real product requirement you helped clarify. What was ambiguous, how did you compare options, and how did the team agree on acceptance criteria?",
    zh: "描述真实需求澄清经历：歧义是什么、如何比较选项、怎样确定验收标准。",
    say: "On one search feature, the requirement didn't specify what should happen when the input was cleared. I raised two options: showing the full catalog or showing an empty state. I explained how each would affect requests and user expectations. We agreed that clearing the input would restore the full catalog, and I recorded that behavior as an acceptance test.",
    repeat:
      "We turned the agreed behavior into observable acceptance criteria.",
    points: [
      "给出真实且具体的歧义及影响。",
      "本人提出选项并比较取舍。",
      "与相关方达成共识的方法。",
      "明确验收或验证结果。",
    ],
    alternatives: [
      "可以是产品、设计、跨国团队或 API 契约沟通；关键是本人贡献及可验证共识。",
    ],
    words: [
      "stakeholder",
      "requirement ambiguity",
      "trade-off",
      "acceptance criteria",
    ],
    follow: "How did you handle disagreement between stakeholders?",
  }),
  experience({
    id: "X230",
    title: "复杂功能的个人 Ownership",
    en: "Choose one real feature you delivered across frontend and backend. Explain your own responsibilities, the system boundary and a technical problem you resolved. Avoid describing the entire team's work as your own.",
    zh: "选一个真实跨前后端功能。说明个人责任、系统边界和亲自解决的技术问题，不将团队成果当个人成果。",
    say: "I owned the frontend and API integration for an editor workflow. The backend team provided a persistence endpoint, while I designed the draft state and the save behavior. I discovered that a late save could overwrite a newer edit, so I introduced a version check and explicit pending status. I validated the behavior with two overlapping saves and confirmed that the newer draft remained intact.",
    repeat:
      "I distinguish my own ownership from the team's broader contribution.",
    points: [
      "真实用户目标与系统边界。",
      "明确个人职责与团队职责的区别。",
      "一个具体技术问题及自己采取的动作。",
      "说明端到端验收或可验证结果。",
    ],
    alternatives: [
      "可使用 AI 上传菜单、桌面应用或其他真实项目；无需特定技术栈或编造数据。",
    ],
    words: ["ownership", "system boundary", "end-to-end", "responsibility"],
    follow: "Which part was hardest for you personally?",
  }),
  experience({
    id: "X231",
    title: "共用渲染器与组件架构",
    en: "If you've worked on an editor and preview experience, describe how you approached shared rendering, state differences, and testing. Otherwise use a real example of component reuse with different contexts.",
    zh: "如做过编辑器与预览，说明共享渲染、状态差异及测试；否则选真实的多场景组件复用例子。",
    say: "I encountered duplicated rendering logic in an editor and its preview. I extracted a shared renderer that takes a view model, and left editing actions and draft state outside it. The trade-off was an extra data mapping layer, but it kept visual behavior consistent. I tested the same content in both contexts, including empty values and partial drafts.",
    repeat:
      "Separate the shared renderer from context-specific interaction state.",
    points: [
      "真实复用场景与重复逻辑问题。",
      "共享渲染和编辑/预览状态边界。",
      "实际权衡，如抽象复杂度或共用数据契约。",
      "测试一致性或回归验证。",
    ],
    alternatives: [
      "可讲组件库、表单 renderer、跨页面视图；关键是清晰区分可复用显示和特定交互。",
    ],
    words: ["shared renderer", "view model", "draft state", "regression test"],
    follow:
      "How did you avoid the shared component becoming overly configurable?",
  }),
  experience({
    id: "X232",
    title: "解释一次 AI 功能的失败边界",
    en: "Describe a real feature involving an unpredictable API or AI service. What failures did you anticipate, how did you communicate progress to users, and what did you verify before release?",
    zh: "讲一个真实包含不稳定 API 或 AI 服务的功能。考虑哪些失败，如何告知用户进度，上线前验证什么？",
    say: "I worked on an asynchronous upload flow where processing could fail after the file had been accepted. I separated upload progress from processing status and made retrying an explicit action. I tested successful processing, a rejected request and cases where the user left the page during processing. I also made it clear that an automatically generated result still needed user review.",
    repeat:
      "I distinguish processing status from the user's submitted request.",
    points: [
      "真实异步功能、目标和负责范围。",
      "明确失败/重试/部分结果或重复请求等边界。",
      "用户可见状态与沟通。",
      "实际验证，不虚构服务性能或准确率。",
    ],
    alternatives: ["可使用非 AI 的支付、上传、第三方 API 等真实例子。"],
    words: ["processing state", "partial failure", "retry", "idempotency"],
    follow:
      "What happened when a user left the page before processing completed?",
  }),
  experience({
    id: "X233",
    title: "技术分歧和团队协作",
    en: "Tell me about a real technical disagreement. How did you make the options comparable, reach a decision and check its outcome? Explain your role without blaming another engineer.",
    zh: "讲一次真实技术分歧。如何比较方案、达成选择并检查结果？说明你的角色，不责怪他人。",
    say: "A team I worked with considered adding a state-management dependency for a small feature. I suggested comparing the options around ownership, coordination needs and maintenance cost. I prototyped using local state and showed that the existing component boundaries covered the requirements. We agreed to keep the small solution and revisit it if cross-page state became necessary.",
    repeat:
      "I compare options against shared constraints, not personal preferences.",
    points: [
      "具体分歧、共同目标和约束。",
      "本人提供证据或可比较选项。",
      "尊重其他人并说明决策过程。",
      "真实结果及后续验证/反思。",
    ],
    alternatives: [
      "可以是技术栈、模块边界或交付方式；若没达成共识，诚实描述上升路径。",
    ],
    words: [
      "shared constraint",
      "maintenance cost",
      "decision criteria",
      "evidence",
    ],
    follow: "What would make you revisit that decision?",
  }),
  experience({
    id: "X234",
    title: "Debug 生产问题与复盘",
    en: "Describe a real incident or regression you helped resolve. Explain how you narrowed the scope, chose a safe mitigation, communicated status and prevented recurrence.",
    zh: "讲一个真实协助解决的问题或回归：缩小范围、安全缓解、同步状态、防止复发。",
    say: "After a change to a search feature, users could sometimes see results from the previous query. I reproduced it with reversed response order and found that both request callbacks could update the same state. I added a generation check, reported the remaining cases we needed to test, and created a regression test for stale success and failure. The test prevented the original sequence from breaking again.",
    repeat: "I separate immediate mitigation from root-cause investigation.",
    points: [
      "真实问题及影响范围（不编造严重程度）。",
      "证据与本人定位动作。",
      "安全缓解措施及状态同步。",
      "实际防复发或复盘措施。",
    ],
    alternatives: [
      "可讲开发环境或验收回归，不必是重大生产事故；验证与学习真实即可。",
    ],
    words: ["mitigation", "root cause", "regression", "incident review"],
    follow: "How did you decide the mitigation was safe enough?",
  }),
];

export function speakingCard(q: Input): Partial<Card> {
  const speaking: SpeakingQuestion = {
    category: q.category,
    seconds: q.seconds,
    repeat: q.repeat,
    keyPoints: q.points,
    alternatives: q.alternatives,
    vocabulary: q.words,
  };
  return {
    title: q.title,
    en: q.en,
    zh: q.zh,
    say: q.say,
    speaking,
    answer: q.points.map((p, i) => i + 1 + ". " + p).join("\n"),
    follow: q.follow,
    trap: "",
    extra: "",
    code: "",
    solutions: [],
    p: "P0",
    kind: "D",
    questionType: "speaking",
    taskType: q.task ?? "knowledge",
    answerMode: "voice",
    topics: ["English interview", q.topic],
    difficulty:
      q.difficulty ??
      (q.category === "communication"
        ? "easy"
        : q.category === "technical"
          ? "medium"
          : "hard"),
    refs: q.refs ?? [],
  };
}
export function speakingDraft(before: Library): Patch {
  if (before.revision !== 3 || before.items.length !== 198)
    throw Error("Expected reviewed v3.2 release");
  const changes: Patch["changes"] = [];
  for (const q of speakingQuestions) {
    const prior = before.items.find((e) => e.q.id === q.id);
    changes.push({
      id: q.id,
      version: prior?.version ?? 0,
      impact: "major",
      set: {
        ...speakingCard(q),
        ...(prior
          ? { feedback: null, verification: null, codeLanguage: null }
          : {}),
      },
    });
  }
  const units = structuredClone(before.units);
  const unit = units.find((u) => u.name === "英文技术沟通");
  if (!unit) throw Error("Missing English unit");
  const added = (c: SpeakingCategory) =>
    speakingQuestions
      .filter(
        (q) => q.category === c && !before.items.some((e) => e.q.id === q.id),
      )
      .map((q) => q.id);
  for (const [category, title] of [
    ["communication", "面试沟通进阶"],
    ["technical", "技术问答 · 基础"],
    ["scenario", "场景口述与 Debug"],
    ["experience", "项目经历与个人贡献"],
  ] as const) {
    const ids = added(category);
    if (category === "technical") {
      unit.lessons.push(
        { title, ids: ids.slice(0, 7) },
        { title: "技术问答 · React 与浏览器", ids: ids.slice(7) },
      );
    } else unit.lessons.push({ title, ids });
  }
  return {
    base: before.revision,
    reason: "v3.3：专用口语分类、英文参考回答、逐题 Rubric 与跟读短句",
    changes,
    course: {
      units,
      priority: before.priority,
      phrases: [...before.phrases, ...added("communication")],
      archived: before.archived,
    },
  };
}
