import type { Entry } from "../contracts/contracts";
import type { TaskType, AnswerMode } from "../contracts/question";

const html = "https://html.spec.whatwg.org/multipage/sections.html";
const landmark = "https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/";
const names =
  "https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/";
const wcag = "https://www.w3.org/WAI/WCAG22/quickref/";
const ariaHidden =
  "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden";
const inert =
  "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert";
const forms = "https://html.spec.whatwg.org/multipage/forms.html";
const dialog = "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/";
const status =
  "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role";
type Input = Pick<Entry["q"], "title" | "en" | "zh" | "answer" | "say"> & {
  taskType: TaskType;
  answerMode: AnswerMode;
  difficulty: "easy" | "medium" | "hard";
  topic: string;
  refs: string[];
  code?: string;
  options?: string[];
  correctIndices?: number[];
  solutions?: string[];
  trap?: string;
};
function question(n: number, { topic, ...q }: Input): Entry["q"] {
  return {
    id: "X" + (100 + n),
    p: "P0",
    kind: "D",
    code: "",
    trap: "",
    extra: "",
    follow: "",
    solutions: [],
    ...q,
    topics: ["HTML & Accessibility", topic],
    ...(q.code ? { codeLanguage: "html" as const } : {}),
    // questionType is a compatibility field for pre-3.2 clients, not taxonomy.
    questionType:
      q.answerMode === "voice"
        ? "speaking"
        : q.options?.length
          ? q.code
            ? "code-reading"
            : "choice"
          : q.taskType === "knowledge"
            ? "technical-qa"
            : q.taskType,
  };
}
export const accessibilityQuestions: Entry["q"][] = [
  question(1, {
    title: "页面级与文章级 header/footer",
    taskType: "code-reading",
    answerMode: "multiple",
    difficulty: "medium",
    topic: "Landmarks",
    en: "In this document, select every element that creates one of the page landmarks banner, main or contentinfo through its native semantics.",
    zh: "在这份文档中，选出所有通过原生语义创建 banner、main 或 contentinfo 页面地标的元素。",
    code: `<header id="site-head">Acme News</header>
<main id="content">
  <article>
    <header id="story-head"><h1>New library opens</h1></header>
    <p>The library opens on Monday.</p>
    <footer id="story-foot">By Ada</footer>
  </article>
</main>
<footer id="site-foot">Privacy and copyright</footer>`,
    options: [
      "#site-head: banner",
      "#content: main",
      "#story-head and #story-foot: banner and contentinfo",
      "#site-foot: contentinfo",
    ],
    correctIndices: [0, 1, 3],
    answer:
      "site-head 位于文档层级，映射 banner；content 是 main；site-foot 映射 contentinfo。article 内的 header/footer 是该文章的引导/结尾内容，不是页面 banner 或 contentinfo。",
    say: "The site header is the banner, the main element is the main landmark, and the site footer is contentinfo. Article-level headers and footers are scoped to their article.",
    refs: [html, landmark],
  }),
  question(2, {
    title: "SPA 中多个 main",
    taskType: "code-reading",
    answerMode: "single",
    difficulty: "easy",
    topic: "Landmarks",
    en: "An SPA keeps two route views in the DOM. Which markup follows the HTML rule on multiple main elements when only Orders is active?",
    zh: "SPA 在 DOM 中保留两份路由页面，当前仅 Orders 激活。哪种写法符合 HTML 关于多个 main 的规则？",
    options: [
      "<main>Orders</main><main hidden>Settings</main>",
      "<main>Orders</main><main>Settings</main>",
      "<main>Orders<main>Settings</main></main>",
      '<main>Orders</main><main aria-hidden="true">Settings</main>',
    ],
    answer:
      "同一文档不能有超过一个未带 hidden 属性的 main。inactive 路由可卸载，或保留带 hidden 的 main；aria-hidden 不是 HTML hidden 属性，也不自动禁用交互。main 应对应当前文档主要内容。",
    say: "I would render one active main, or keep the inactive main explicitly hidden. ARIA hidden alone is not the HTML hidden attribute.",
    refs: [
      "https://html.spec.whatwg.org/multipage/grouping-content.html#the-main-element",
      landmark,
    ],
  }),
  question(3, {
    title: "article、section 还是 div",
    taskType: "knowledge",
    answerMode: "single",
    difficulty: "easy",
    topic: "Semantic HTML",
    en: "A news page contains a complete story that can be syndicated independently, a themed subsection called Related stories, and a wrapper used only for spacing. Which elements best fit those three, in order?",
    zh: "新闻页有一篇可独立转载的完整新闻、一个有明确主题的「相关新闻」区域，以及仅用于间距的容器。依次使用什么元素？",
    options: [
      "article / section / div",
      "section / article / section",
      "main / article / nav",
      "article / footer / article",
    ],
    answer:
      "article 表示可独立成立、复用或分发的内容；section 表示有主题的文档分区，通常配标题；纯布局容器使用 div，不强行赋予语义。",
    say: "I use article for an independent story, section for a thematic grouping, and div for a wrapper with no semantic purpose.",
    refs: [html],
  }),
  question(4, {
    title: "section 何时成为 region",
    taskType: "code-reading",
    answerMode: "single",
    difficulty: "medium",
    topic: "Landmarks",
    en: "Which section is exposed as a named region landmark under HTML accessibility mappings? ",
    zh: "按 HTML 可访问性映射，哪个 section 会成为具有名称的 region 地标？",
    code: `<main>
  <section id="a"><h2>Overview</h2><p>Summary</p></section>
  <section id="b" aria-labelledby="pricing">
    <h2 id="pricing">Pricing</h2><p>Plans</p>
  </section>
  <div id="c"><h2>Help</h2></div>
</main>`,
    options: [
      "#b, named Pricing",
      "#a and #b, because each has an h2",
      "#c, named Help",
      "All three",
    ],
    answer:
      "section 有可访问名称时才映射 region。aria-labelledby 引用存在的 h2，将 Pricing 作为区域名称。普通 section 内的 h2 仍是 heading，但不自动建立具名 region。",
    say: "Only the second section has an explicitly computed accessible name, so it becomes the Pricing region.",
    refs: [landmark, names],
  }),
  question(5, {
    title: "多个导航区域的名称",
    taskType: "debug",
    answerMode: "text",
    difficulty: "easy",
    topic: "Landmarks",
    en: "A page has a primary navigation and a distinct breadcrumb navigation. A screen reader landmark list cannot distinguish them by name. Make the smallest semantic change without changing the links.",
    zh: "页面有主导航与面包屑导航，屏幕阅读器地标列表中无法通过名称区分它们。保留链接，做最小语义修复。",
    code: `<nav><a href="/">Home</a> <a href="/shop">Shop</a></nav>
<nav><a href="/shop">Shop</a> / <span>Phones</span></nav>`,
    answer:
      '保留两处 nav，以 aria-label="Primary"、aria-label="Breadcrumb" 区分；有可见标题则可用 aria-labelledby。当前页可用 aria-current="page" 表达。无须重复 role="navigation"。',
    say: "Both are navigation landmarks. I give each a distinct accessible name such as Primary and Breadcrumb, and mark the current page when relevant.",
    refs: [landmark, names],
    solutions: [
      '<nav aria-label="Primary"><a href="/">Home</a> <a href="/shop">Shop</a></nav>\n<nav aria-label="Breadcrumb"><a href="/shop">Shop</a> / <span aria-current="page">Phones</span></nav>',
    ],
  }),
  question(6, {
    title: "aside 的语义不等于侧边布局",
    taskType: "knowledge",
    answerMode: "multiple",
    difficulty: "easy",
    topic: "Semantic HTML",
    en: "Select both appropriate uses of aside in a guide page. Decide based on content rather than its visual position.",
    zh: "为指南页面选择两种适合使用 aside 的内容，根据内容语义而不是视觉位置判断。",
    options: [
      "A related glossary that can be read separately",
      "The only main instructions, visually placed on the right",
      "A tangential author biography",
      "A grid wrapper used only to add a gap",
    ],
    correctIndices: [0, 2],
    answer:
      "aside 表示与周围主要内容间接相关、可相对独立理解的补充信息，例如术语表或作者介绍。核心步骤仍属于 main；布局 wrapper 用 div。",
    say: "Aside is for tangential, independently meaningful content; its position on the screen does not determine its semantics.",
    refs: [html, landmark],
  }),
  question(7, {
    title: "Screen Reader 与可访问性树",
    taskType: "knowledge",
    answerMode: "text",
    difficulty: "easy",
    topic: "Screen Reader",
    en: "A colleague says a screen reader simply reads the text shown on screen from top to bottom. What is missing from that explanation, and how can a user navigate a semantic page?",
    zh: "同事说屏幕阅读器只会从上到下朗读屏幕可见文字。这种解释漏掉什么？用户如何导航语义化页面？",
    answer:
      "浏览器将 DOM、原生语义、CSS 可见性与 ARIA 等映射到平台可访问性 API；辅助技术据此获取角色、名称、状态、层级和可用操作。用户可按标题、地标、链接或表单控件跳转，也可逐项阅读。具体语音和快捷键取决于浏览器及屏幕阅读器。",
    say: "Screen readers use the accessibility tree and platform APIs, not just visible text. Roles, names, states and landmarks support navigation and interaction.",
    refs: [landmark, names],
  }),
  question(8, {
    title: "CSS 隐藏与 Accessibility Tree",
    taskType: "code-reading",
    answerMode: "multiple",
    difficulty: "medium",
    topic: "Accessibility Tree",
    en: "Assume the buttons have no other styles or attributes and their ancestors are visible. Select every button that remains normally keyboard-focusable and exposed to accessibility APIs.",
    zh: "按钮无其他样式或属性、祖先可见。选出所有仍通常可通过键盘聚焦并暴露给无障碍 API 的按钮。",
    code: `<button style="display:none">A</button>
<button style="visibility:hidden">B</button>
<button style="opacity:0">C</button>
<button>D</button>`,
    options: ["A", "B", "C", "D"],
    correctIndices: [2, 3],
    answer:
      "display:none 与 visibility:hidden 使 A/B 不参与正常可访问性与焦点；opacity:0 只改变绘制透明度，C 仍可聚焦且通常暴露给辅助技术。D 正常。不能把透明度当作隐藏交互的方法。",
    say: "Opacity zero only changes visual rendering; C and D remain focusable and accessible. Display none and visibility hidden normally hide the elements from assistive technology.",
    refs: [
      ariaHidden,
      "https://developer.mozilla.org/en-US/docs/Web/CSS/opacity",
    ],
  }),
  question(9, {
    title: "Accessible name 的优先级",
    taskType: "code-reading",
    answerMode: "single",
    difficulty: "medium",
    topic: "Accessible Name",
    en: "What is the computed accessible name of the text input? Assume all referenced elements are present and visible.",
    zh: "文本输入框的计算可访问名称是什么？引用元素均存在且可见。",
    code: `<label for="q">Product search</label>
<span id="caption">Find a product</span>
<input id="q" aria-label="Search"
       aria-labelledby="caption" placeholder="Name">`,
    options: ["Find a product", "Product search", "Search", "Name"],
    answer:
      "本例有效 aria-labelledby 优先于 aria-label 和原生 label，计算名称为 Find a product。实际不要同时设置互相冲突的标签；优先使用清晰可见且关联的 label。",
    say: "The accessible name is Find a product, because the valid aria-labelledby reference takes precedence over aria-label and the native label.",
    refs: [names],
  }),
  question(10, {
    title: "名称与描述的区别",
    taskType: "code-reading",
    answerMode: "single",
    difficulty: "medium",
    topic: "Accessible Name",
    en: "Which pair is the input's accessible name and accessible description, respectively?",
    zh: "该输入框的可访问名称、可访问描述分别是什么？",
    code: `<label for="email">Email</label>
<input id="email" type="email" aria-describedby="hint">
<p id="hint">Use your work email.</p>`,
    options: [
      "Email / Use your work email.",
      "Use your work email. / Email",
      "Email Use your work email. / no description",
      "No name / Use your work email.",
    ],
    answer:
      "label 关联提供名称 Email；aria-describedby 指向 hint，提供额外说明。可访问描述不代替名称，实际朗读顺序随辅助技术设置而变化。",
    say: "The label provides the name Email. The describedby reference provides supporting instructions without replacing that name.",
    refs: [names, forms],
  }),
  question(11, {
    title: "图标按钮的名称与可见标签",
    taskType: "debug",
    answerMode: "code",
    difficulty: "easy",
    topic: "Accessible Name",
    en: "This icon-only button closes the filters panel. Repair it so its accessible name identifies the action. Keep the native button and avoid announcing the decorative icon twice.",
    zh: "此图标按钮用于关闭筛选面板。修复它，使可访问名称描述该动作。保留原生 button，避免装饰图标被重复播报。",
    code: `<button type="button">
  <svg viewBox="0 0 16 16"><path d="M2 2L14 14M14 2L2 14"/></svg>
</button>`,
    answer:
      '给按钮 aria-label="Close filters"，SVG 添加 aria-hidden="true"（仅装饰）；如果按钮有可见文字，用文字提供名称，无须重复标签。名称描述动作，不描述图标形状。',
    say: "I give the button the name Close filters and hide the decorative SVG from the accessibility tree.",
    refs: [names, ariaHidden],
    solutions: [
      '<button type="button" aria-label="Close filters">\n  <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M2 2L14 14M14 2L2 14"/></svg>\n</button>',
    ],
  }),
  question(12, {
    title: "图片 alt 根据用途决定",
    taskType: "knowledge",
    answerMode: "single",
    difficulty: "easy",
    topic: "Accessible Name",
    en: "A product card already has the visible text 'Blue travel mug'. Its image adds no information and is not interactive. Which alt value prevents redundant announcements?",
    zh: "商品卡片已有可见文字 Blue travel mug，图片无新增信息且不可交互。哪种 alt 值可避免重复播报？",
    options: [
      'alt=""',
      "Omit alt entirely",
      'alt="image"',
      'alt="Blue travel mug product image"',
    ],
    answer:
      "纯装饰或完全冗余图像使用空 alt，明确其不需提供文本替代。省略 alt 与空 alt 不同；图片若传达颜色、状态等独有信息，应用有意义的 alt。",
    say: "I use an empty alt for a purely decorative or redundant image. Informative images need an equivalent text alternative.",
    refs: ["https://www.w3.org/WAI/tutorials/images/decorative/", wcag],
  }),
  question(13, {
    title: "aria-hidden 不能禁用交互",
    taskType: "code-reading",
    answerMode: "single",
    difficulty: "medium",
    topic: "ARIA",
    en: "What happens to Save in this visible panel? Assume standard native button behavior and no other attributes or styles.",
    zh: "在可见面板中，Save 按钮会发生什么？假定原生 button 行为且无其他属性或样式。",
    code: `<div aria-hidden="true">
  <button aria-hidden="false">Save</button>
</div>`,
    options: [
      "It can still receive keyboard focus, but is excluded from the accessibility tree by its ancestor.",
      "It is hidden visually and cannot be clicked.",
      "aria-hidden=false restores its accessibility exposure.",
      "It behaves like a disabled button.",
    ],
    answer:
      "祖先 aria-hidden=true 排除整个子树，后代 false 无法覆盖；它不改变视觉或焦点/点击机制。可聚焦按钮被藏在辅助技术之外是错误用法，应该移除不当的 aria-hidden 或真正隐藏/禁用相关控件。",
    say: "The ancestor hides the accessible subtree but does not disable keyboard interaction. A descendant cannot override that ancestor with aria-hidden=false.",
    refs: [ariaHidden],
  }),
  question(14, {
    title: "inert 与 disabled",
    taskType: "code-reading",
    answerMode: "multiple",
    difficulty: "medium",
    topic: "Keyboard",
    en: "Select every true statement about these three visible elements. Assume only standard native behavior and no other attributes.",
    zh: "选择所有关于以下可见元素的正确结论。仅考虑原生行为，无其他属性。",
    code: `<div inert><button>A</button></div>
<button disabled>B</button>
<button aria-disabled="true">C</button>`,
    options: [
      "A is removed from normal tab focus and accessibility exposure.",
      "B is not a disabled control because disabled is Boolean.",
      "C remains keyboard-focusable; ARIA alone does not suppress its click behavior.",
      "The inert attribute makes its subtree visually disappear.",
    ],
    correctIndices: [0, 2],
    answer:
      "inert 使整个子树不可交互、退出焦点顺序及可访问性树，但不自动隐藏视觉；原生 disabled 使 B 禁用。aria-disabled 仅表达禁用语义，C 仍保持原生可聚焦和激活行为，需要代码约束动作。",
    say: "Inert removes interaction and accessibility exposure from a subtree. Native disabled prevents button activation, while aria-disabled is semantics only.",
    refs: [
      inert,
      "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled",
    ],
  }),
  question(15, {
    title: "原生 button 与 role=button",
    taskType: "debug",
    answerMode: "code",
    difficulty: "easy",
    topic: "Keyboard",
    en: "This div opens a dialog on mouse click. Replace it with one native element so both Enter and Space work, and avoid accidental form submission.",
    zh: "此 div 鼠标点击会打开弹窗。改为一个原生元素，让 Enter 和 Space 均可激活，并避免意外提交所在表单。",
    code: `<form>
  <div role="button" tabindex="0" onclick="openFilters()">Filters</div>
</form>`,
    answer:
      "用 type=button 的原生 button，保留 click handler。role 与 tabindex 只能改变暴露语义、聚焦能力，不自动提供原生键盘激活。真实弹窗还应处理焦点与关闭行为。",
    say: "A real button with type button supports native keyboard activation and avoids submitting the form.",
    refs: [forms, "https://www.w3.org/WAI/ARIA/apg/patterns/button/"],
    solutions: [
      '<form>\n  <button type="button" onclick="openFilters()">Filters</button>\n</form>',
    ],
  }),
  question(16, {
    title: "Tab 顺序与 tabindex",
    taskType: "code-reading",
    answerMode: "single",
    difficulty: "medium",
    topic: "Keyboard",
    en: "Starting before the page controls and using sequential forward Tab navigation, what is the order? Assume all elements are visible, enabled, and no other focusable elements exist.",
    zh: "从页面控件前开始连续按 Tab，焦点依次经过哪些元素？假定元素均可见、未禁用且页面无其他可聚焦元素。",
    code: `<button id="a">A</button>
<button id="b" tabindex="2">B</button>
<button id="c" tabindex="1">C</button>
<button id="d" tabindex="-1">D</button>
<button id="e" tabindex="0">E</button>`,
    options: [
      "C → B → A → E",
      "A → B → C → D → E",
      "B → C → A → D → E",
      "A → E → C → B",
    ],
    answer:
      "正 tabindex 优先按数值升序，随后 tabindex=0 或默认顺序按 DOM；负 tabindex 可程序聚焦但不在常规 Tab 顺序。生产应避免正 tabindex，按自然 DOM 阅读顺序排布。",
    say: "Positive tabindex values come first in ascending order, then the normal DOM order. A negative tabindex is excluded from sequential Tab navigation.",
    refs: [
      "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex",
      wcag,
    ],
  }),
  question(17, {
    title: "搜索结果更新与 live region",
    taskType: "coding",
    answerMode: "code",
    difficulty: "medium",
    topic: "Dynamic Updates",
    en: "The user is typing in a search field. Add an initially empty status region and update it when the latest request succeeds with 3 results. Do not move focus or announce every keystroke.",
    zh: "用户正在搜索框输入。增加一个初始为空的状态区域，最新请求成功返回 3 条时更新它。不要移动焦点或每输入一个字符就播报。",
    answer:
      "在 DOM 中预先放置 role=status 节点，确认响应属于当前查询才更新 textContent。status 默认 polite，适合普通结果数量；无需把焦点移到消息，更不应使用 assertive 打断输入。实际播报时机由辅助技术决定。",
    say: "I keep focus in the search field and update an existing polite status region only when the current request finishes.",
    refs: [status, wcag],
    solutions: [
      '<label for="search">Search products</label>\n<input id="search" type="search">\n<p id="result-status" role="status"></p>\n<script>\n// Call only when the newest request has succeeded.\nfunction showCount(count) {\n  document.getElementById("result-status").textContent = count + " results found";\n}\nshowCount(3);\n</script>',
    ],
  }),
  question(18, {
    title: "表单报错的可访问反馈",
    taskType: "debug",
    answerMode: "code",
    difficulty: "medium",
    topic: "Accessible Forms",
    en: "After a failed email submission, the field is marked only by a red border. Show a visible error, connect it to the field, and expose the invalid state. Assume the error is that the email is required.",
    zh: "邮箱提交失败后只有红色边框。显示可见错误、将错误与字段关联并暴露无效状态。假设错误原因是未填写邮箱。",
    code: `<label for="email">Email</label>
<input id="email" type="email" class="red-border">`,
    answer:
      "提供明确文本错误（填写邮箱），使用 aria-invalid=true 以及 aria-describedby 关联错误 ID。修正后移除 invalid 和错误关联；表单提交失败可把焦点引导至首个无效字段或错误摘要，避免仅靠颜色。",
    say: "I expose a visible error, associate it with the input using describedby, and mark the field invalid. I remove the error state once corrected.",
    refs: [
      forms,
      "https://www.w3.org/WAI/WCAG22/Understanding/error-identification",
    ],
    solutions: [
      '<label for="email">Email</label>\n<input id="email" type="email" required aria-invalid="true" aria-describedby="email-error">\n<p id="email-error">Enter your email address.</p>',
    ],
  }),
  question(19, {
    title: "模态 Dialog 焦点管理",
    taskType: "system-design",
    answerMode: "text",
    difficulty: "hard",
    topic: "Dialog",
    en: "Design an accessible filter dialog opened by a button. Describe its name, initial focus, Tab behavior, Escape, background interaction, and focus after closing. What would you actually test?",
    zh: "设计由按钮打开的无障碍筛选弹窗，说明名称、初始焦点、Tab、Escape、背景交互、关闭后焦点以及实际验证方法。",
    answer:
      "优先原生 dialog.showModal()，用 aria-labelledby 关联标题，选择合适的初始焦点；模态期间背景不可交互，Tab/Shift+Tab 不能落入后台控件。提供可见关闭按钮及 Escape 关闭行为。关闭后通常恢复触发按钮焦点（若被删除则选择逻辑后续焦点）。键盘测试，并检查至少一组实际浏览器+屏幕阅读器。",
    say: "I use a named modal dialog, put focus inside, keep keyboard interaction within the modal, support Escape, and restore focus to the opener when it closes.",
    refs: [dialog, wcag],
  }),
  question(20, {
    title: "跳过导航与 SPA 路由焦点",
    taskType: "system-design",
    answerMode: "voice",
    difficulty: "medium",
    topic: "Screen Reader",
    en: "In an interview, explain how you would make a single-page application easier to navigate for keyboard and screen reader users when the header persists and the main route changes.",
    zh: "英文面试中，说明 SPA 在头部持续存在、主要路由切换时，怎样方便键盘与屏幕阅读器用户导航。",
    answer:
      "提供可聚焦时可见的 Skip to main content 链接，指向当前 main/可聚焦标题。保持一个有效 main、合理 heading 层级与地标。路由切换更新 document.title，在完整新页面切换时把焦点移至合适的新标题或 main（tabindex=-1 可程序聚焦）；仅输入筛选或局部刷新不抢走输入焦点。实际用 Tab、浏览器 accessibility tree 和屏幕阅读器验证。",
    say: "I provide a skip link and a clear main landmark. On a true route change I update the title and move focus to the new heading when appropriate, while preserving focus during local updates. I verify with keyboard and a real screen reader.",
    refs: [landmark, wcag],
  }),
];
