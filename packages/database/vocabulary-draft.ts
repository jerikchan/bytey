import type { Library, Patch } from "../contracts/bank";
import type { VocabularyDetail } from "../contracts/speaking-question";

// Broad American-English IPA; phrase stress is a teaching approximation.
// Examples and Chinese explanations are original and written for developer interviews.
// Each row is a shared editorial source, copied into the versioned question payload.
const rows = `
abort signal|əˈbɔrt ˈsɪɡnəl|中止信号；通知支持取消的异步操作停止|Pass the abort signal to fetch before starting the request.|发起请求前，将中止信号传给 fetch。
acceptance criteria|əkˈsɛptəns kraɪˈtɪriə|验收标准；用于判断功能是否满足要求的条件（复数）|We agreed on acceptance criteria before implementing the search.|我们在实现搜索前确定了验收标准。
acceptance criterion|əkˈsɛptəns kraɪˈtɪriən|一项验收标准；criteria 的单数|One acceptance criterion is that clearing the input restores the full list.|一项验收标准是清空输入后恢复完整列表。
acceptance evidence|əkˈsɛptəns ˈɛvɪdəns|验收证据；证明功能符合约定的测试或观察结果|I shared the acceptance evidence from our browser tests.|我分享了浏览器测试得到的验收证据。
accessibility exposure|əkˌsɛsəˈbɪləti ɪkˈspoʊʒər|无障碍暴露；元素是否为辅助技术提供可访问的信息|Aria-hidden affects accessibility exposure, not pointer interaction.|aria-hidden 影响无障碍暴露，而非指针交互。
accessibility tree|əkˌsɛsəˈbɪləti triː|可访问性树；浏览器向辅助技术呈现角色、名称和状态的结构|Inspect the accessibility tree to verify the button's name.|检查可访问性树，确认按钮的名称。
accessible name|əkˈsɛsəbəl neɪm|可访问名称；辅助技术用以识别控件的名称|An icon-only button needs a meaningful accessible name.|仅图标的按钮需要有意义的可访问名称。
as the user types|æz ðə ˈjuːzər taɪps|随着用户输入；强调输入过程中的实时行为|Should the results update as the user types?|结果是否应该随着用户输入而更新？
assertion|əˈsɝʃən|断言；测试中用于验证实际结果是否满足预期的检查|The assertion checks that the newest result stays visible.|该断言检查最新结果是否保持可见。
batching|ˈbætʃɪŋ|批处理；将多次更新合并处理，以减少不必要的工作|React batching can combine state updates from one event.|React 的批处理可以合并一次事件中的状态更新。
binding|ˈbaɪndɪŋ|绑定；变量名与其值或存储位置的关联|Each iteration with let creates a new binding.|使用 let 时，每次迭代都会创建新的绑定。
border box|ˈbɔrdər bɑks|边框盒；包含内容、内边距和边框，不含外边距|The border box is 250 pixels wide.|边框盒的宽度为 250 像素。
bottleneck|ˈbɑtəlˌnɛk|性能瓶颈；限制系统速度或吞吐量的环节|We measured the bottleneck before optimizing the component.|优化组件前，我们先测量了性能瓶颈。
bubbling|ˈbʌbəlɪŋ|冒泡；事件从目标元素向祖先传播的阶段|Event bubbling allows one listener to handle dynamic rows.|事件冒泡让一个监听器可以处理动态行。
cache key|kæʃ kiː|缓存键；标识特定缓存数据的键|Include the current filter in the cache key.|将当前筛选条件加入缓存键。
cancellation|ˌkænsəˈleɪʃən|取消；停止不再需要的操作或请求|Cancellation reduces unnecessary work, but we still check request identity.|取消可以减少不必要的工作，但我们仍会检查请求身份。
cascade layer|kæˈskeɪd ˈleɪər|层叠层；CSS 中组织声明优先顺序的机制|The cascade layer can determine which declaration wins before specificity is compared.|层叠层可在比较选择器权重前决定哪条声明胜出。
change callback|tʃeɪndʒ ˈkɔlˌbæk|变更回调；数据发生变化时通知调用方的函数|The controlled input receives a value and a change callback.|受控输入框接收一个值和一个变更回调。
clarify|ˈklærəˌfaɪ|澄清；让需求或问题变得明确|I'd like to clarify how empty queries should behave.|我想澄清空查询应该如何处理。
cleanup|ˈkliːnˌʌp|清理；释放资源、移除监听器或使旧操作失效|The effect's cleanup closes the previous connection.|Effect 的清理函数关闭前一个连接。
closest|ˈkloʊsəst|最近的；Element.closest 查找自身或最近的匹配祖先|Use closest to find the button around a clicked icon.|使用 closest 查找被点击图标所在的按钮。
closure|ˈkloʊʒər|闭包；函数及其能够访问的词法环境|The closure captures the binding from that render.|该闭包捕获那次渲染中的绑定。
cold load|koʊld loʊd|冷加载；缓存未命中或初次加载时的访问|Measure a cold load with the browser cache disabled.|禁用浏览器缓存后测量冷加载。
composition|ˌkɑmpəˈzɪʃən|组合；由小模块或组件组装功能的设计方式|Component composition keeps the dialog flexible.|组件组合让弹窗保持灵活。
computed styles|kəmˈpjuːtɪd staɪlz|计算样式；浏览器为元素计算的样式值，getComputedStyle 返回解析后的值|I inspected the computed styles to find the applied color.|我检查计算样式以确认实际生效的颜色。
computed value|kəmˈpjuːtɪd ˈvæljuː|计算值；CSS 根据指定值及相关规则计算出的值|The child inherits the parent's computed value when inheritance applies.|继承生效时，子元素继承父元素的计算值。
containing block|kənˈteɪnɪŋ blɑk|包含块；决定某些布局尺寸及定位参考范围的矩形区域|The containing block affects how the element is positioned.|包含块影响元素的定位方式。
content box|ˈkɑntɛnt bɑks|内容盒；只包含元素内容，不含内边距与边框|With content-box sizing, width describes the content box.|使用 content-box 时，width 指内容盒宽度。
continuation|kənˌtɪnjuˈeɪʃən|后续执行；异步操作完成后恢复的代码流程|The async function's continuation runs after the awaited promise settles.|等待的 Promise 敲定后，异步函数的后续代码才会执行。
controlled component|kənˈtroʊld kəmˈpoʊnənt|受控组件；关键状态由外部传入并通过回调更新的组件|A controlled component lets its parent coordinate the selected value.|受控组件让父组件协调选中的值。
controlled promise|kənˈtroʊld ˈprɑməs|可控 Promise；测试中由测试代码主动决定完成时机的 Promise|We use a controlled promise to simulate a slow response.|我们用可控 Promise 模拟慢响应。
correct myself|kəˈrɛkt maɪˈsɛlf|纠正自己的说法；面试中主动修正错误|Let me correct myself: an HTTP error does not always reject fetch.|我修正一下：HTTP 错误并不总会导致 fetch reject。
cursor|ˈkɝsər|游标；分页时标识下一段数据起始位置的值|The API returns a cursor for the next page.|API 返回用于获取下一页的游标。
debounce window|diːˈbaʊns ˈwɪndoʊ|防抖等待窗口；等待输入停止、尚未触发函数的时间段|A stale response can arrive during the debounce window.|旧响应可能在防抖等待窗口内返回。
decision criteria|dɪˈsɪʒən kraɪˈtɪriə|决策标准；用于比较候选方案的条件|Our decision criteria were maintenance cost and testability.|我们的决策标准是维护成本和可测试性。
declaration|ˌdɛkləˈreɪʃən|声明；CSS 中的属性和值组合，例如 color: blue|The important declaration wins in this cascade context.|在这个层叠上下文中，important 声明胜出。
deduplicate|diːˈduːpləˌkeɪt|去重；依据指定键或规则删除重复数据|Deduplicate the rows by their stable IDs.|按稳定 ID 对数据行去重。
deferred promise|dɪˈfɝd ˈprɑməs|延迟控制的 Promise；可在测试指定时机 resolve 或 reject|Resolve the deferred promise after the newer request succeeds.|在较新的请求成功后再完成这个延迟控制的 Promise。
dependencies|dɪˈpɛndənsiz|依赖项；代码或 Effect 依赖的值或模块|The effect reruns when its reactive dependencies change.|当其响应式依赖项变化时，Effect 会重新执行。
dependency|dɪˈpɛndənsi|依赖；另一项功能正常运行所依赖的值或模块|Room ID is a dependency of the subscription effect.|房间 ID 是订阅 Effect 的一个依赖项。
derived state|dɪˈraɪvd steɪt|派生状态；可从现有状态或 props 计算出的值|Avoid storing derived state when it can be calculated during render.|可以在渲染中计算时，避免另外存储派生状态。
destination|ˌdɛstəˈneɪʃən|目的地；链接或导航所指向的位置|A link should lead to a meaningful destination.|链接应指向有意义的目的地。
deterministic mock|dɪˌtɝməˈnɪstɪk mɑk|确定性模拟；行为与完成顺序可重复控制的测试替身|A deterministic mock lets us reproduce the race on every run.|确定性模拟让我们每次测试都能复现竞态。
draft state|dræft steɪt|草稿状态；尚未保存或提交的编辑数据|Keep the draft state separate from persisted data.|将草稿状态与持久化数据分开。
duplicate|ˈduːpləkət|重复项；相同 ID 或内容的多余记录（名词）|Ignore a duplicate if its ID has already been processed.|如果该 ID 已处理，就忽略重复项。
edge case|ɛdʒ keɪs|边界情况；容易被常规流程遗漏的特殊输入或状态|An empty query is an important edge case.|空查询是一个重要的边界情况。
effect cleanup|ɪˈfɛkt ˈkliːnˌʌp|Effect 清理；释放上一次副作用创建的资源|Effect cleanup prevents an outdated subscription from staying active.|Effect 清理可以防止过时的订阅继续活跃。
end-to-end|ˌɛnd tə ˈɛnd|端到端；覆盖用户入口至最终结果的完整链路|I verified the save workflow with an end-to-end browser test.|我用端到端浏览器测试验证了保存流程。
error state|ˈɛrər steɪt|错误状态；请求或操作失败时的 UI 状态|Show a separate error state when the request fails.|请求失败时展示独立的错误状态。
error-first callback|ˈɛrər fɝst ˈkɔlˌbæk|错误优先回调；第一个参数通常表示错误的回调约定|Wrap the error-first callback in a promise.|将错误优先回调封装为 Promise。
event delegation|ɪˈvɛnt ˌdɛləˈɡeɪʃən|事件委托；在祖先注册监听器并处理后代事件|Event delegation works well for dynamically inserted rows.|事件委托很适合动态插入的数据行。
event loop|ɪˈvɛnt luːp|事件循环；协调任务、微任务及执行时机的机制|The event loop selects the next task after the microtask checkpoint.|事件循环在微任务检查点后选择下一任务。
evidence|ˈɛvɪdəns|证据；支撑判断的观察、测试或测量结果|The performance trace gave me evidence of repeated layout work.|性能记录提供了反复布局计算的证据。
external system|ɪkˈstɝnəl ˈsɪstəm|外部系统；组件之外需要同步的资源或服务|An effect synchronizes React with an external system.|Effect 使 React 与外部系统保持同步。
fallback|ˈfɔlˌbæk|后备界面或方案；主要内容暂不可用时展示的替代内容|A skeleton can serve as the Suspense fallback.|骨架屏可以作为 Suspense 的后备界面。
flex item|flɛks ˈaɪtəm|弹性项目；flex 容器中参与弹性布局的子元素|The flex item cannot shrink below its automatic minimum size.|弹性项目无法缩小到自动最小尺寸以下。
focus management|ˈfoʊkəs ˈmænɪdʒmənt|焦点管理；控制键盘焦点的移动和恢复|Focus management is essential when opening a modal.|打开模态弹窗时，焦点管理至关重要。
focus on|ˈfoʊkəs ɑn|重点关注；将注意力放在某项问题上|Which elements should I focus on in the code sample?|我应该重点关注代码示例中的哪些元素？
focus restoration|ˈfoʊkəs ˌrɛstəˈreɪʃən|焦点恢复；交互结束后将焦点返回适当位置|Focus restoration returns keyboard users to the opener.|焦点恢复让键盘用户返回打开弹窗的控件。
forced layout|fɔrst ˈleɪˌaʊt|强制布局；几何读取等操作要求浏览器立即计算最新布局|Reading offsetWidth after a style write may trigger forced layout.|写入样式后读取 offsetWidth 可能触发强制布局。
formatting context|ˈfɔrmætɪŋ ˈkɑntɛkst|格式化上下文；元素按照特定 CSS 布局规则排列的环境|A new formatting context can affect how margins collapse.|新的格式化上下文可能影响外边距折叠方式。
function scope|ˈfʌŋkʃən skoʊp|函数作用域；绑定在函数内部的可访问范围|A variable declared with var has function scope when declared inside a function.|在函数中使用 var 声明的变量具有函数作用域。
fundamentals|ˌfʌndəˈmɛntəlz|基础原理；理解更复杂技术所需的核心知识|The exercise assesses JavaScript and DOM fundamentals.|这道练习考察 JavaScript 与 DOM 基础。
generation|ˌdʒɛnəˈreɪʃən|代次；用于区分不同轮请求或状态更新的标识|Each input change starts a new generation.|每次输入变化都会开始新一代请求。
generation guard|ˌdʒɛnəˈreɪʃən ɡɑrd|代次守卫；仅允许当前代次更新数据的检查|A generation guard prevents an old request from updating the list.|代次守卫防止旧请求更新列表。
generation token|ˌdʒɛnəˈreɪʃən ˈtoʊkən|代次令牌；区分异步操作身份的唯一标识|Capture a generation token before scheduling the request.|安排请求前捕获一个代次令牌。
geometry read|dʒiˈɑmətri riːd|几何读取；读取 DOM 的位置或尺寸信息|Batch geometry reads before changing inline styles.|修改内联样式前先批量读取几何信息。
guarantee|ˌɡærənˈtiː|保证；契约明确提供的行为或属性|Does the API guarantee unique product IDs?|API 是否保证商品 ID 唯一？
heading hierarchy|ˈhɛdɪŋ ˈhaɪəˌrɑrki|标题层级；页面标题表达的结构与逻辑关系|A clear heading hierarchy helps screen reader users navigate.|清晰的标题层级帮助屏幕阅读器用户导航。
HTTP status|ˌeɪtʃ tiː tiː ˈpiː ˈsteɪtəs|HTTP 状态；服务器通过响应状态码表达请求结果|Check the HTTP status before parsing the JSON body.|解析 JSON 响应体前检查 HTTP 状态。
hypothesis|haɪˈpɑθəsɪs|假设；基于初步观察、仍需证据验证的解释|My hypothesis is that a new formatting context prevents margin collapsing in this case.|我的假设是，此处新的格式化上下文阻止了外边距折叠。
idempotency|ˌaɪdəmˈpoʊtənsi|幂等性；重复执行同一逻辑操作，不产生额外业务副作用|Idempotency helps prevent duplicate jobs when a request is retried.|幂等性帮助防止请求重试时创建重复任务。
identity|aɪˈdɛntəti|身份；用于区分对象、请求或记录的唯一标识|Compare request identity rather than the query text alone.|比较请求身份，而不只比较查询文本。
important|ɪmˈpɔrtənt|重要的；CSS 的 !important 标记改变声明在层叠中的优先关系|A parent's important declaration does not automatically override a child's direct declaration.|父元素的 important 声明不会自动覆盖子元素的直接声明。
incident review|ˈɪnsədənt rɪˈvjuː|问题复盘；分析事故原因、处理过程和改进措施|The incident review identified a missing regression test.|问题复盘发现缺少一项回归测试。
inheritance|ɪnˈhɛrətəns|继承；某些 CSS 属性从父元素传递计算值的机制|Color normally uses inheritance when the child has no specified value.|当子元素没有指定值时，color 通常通过继承获得值。
initial focus|ɪˈnɪʃəl ˈfoʊkəs|初始焦点；界面打开后键盘焦点首先到达的位置|Choose an appropriate initial focus when the dialog opens.|弹窗打开时选择合适的初始焦点。
integration test|ˌɪntəˈɡreɪʃən tɛst|集成测试；验证多个模块或服务协同工作的测试|An integration test verifies the API and UI states together.|集成测试同时验证 API 和 UI 状态。
interaction|ˌɪntərˈækʃən|交互；用户与界面之间的操作和反馈|I recorded the same interaction before and after the change.|修改前后，我记录了同一个交互操作。
invalidate|ɪnˈvæləˌdeɪt|使失效；标记缓存数据或旧异步操作不再有效|Invalidate the previous request as soon as the input changes.|输入一变化，就立即使前一个请求失效。
invalidation|ɪnˌvæləˈdeɪʃən|失效处理；使缓存不再被视为最新以便刷新|Query invalidation marks cached server data as stale.|查询失效处理将缓存的服务端数据标记为过时。
keyboard activation|ˈkiːˌbɔrd ˌæktɪˈveɪʃən|键盘激活；通过 Enter、Space 等键执行控件动作|Native buttons support keyboard activation with Enter and Space.|原生按钮支持通过 Enter 和 Space 激活。
keyboard focus|ˈkiːˌbɔrd ˈfoʊkəs|键盘焦点；当前接收键盘输入的元素|Keep keyboard focus in the search field while results update.|结果更新期间保持键盘焦点在搜索框中。
landmark|ˈlændˌmɑrk|地标；辅助技术用于识别和跳转页面主要区域的语义角色|The main landmark identifies the primary page content.|main 地标标识页面主要内容。
layout shift|ˈleɪˌaʊt ʃɪft|布局偏移；元素在页面上发生意外位置移动|Reserve space for the skeleton to reduce layout shifts.|为骨架屏预留空间以减少布局偏移。
layout thrashing|ˈleɪˌaʊt ˈθræʃɪŋ|布局抖动；交替读写布局导致反复同步计算的性能问题|Alternating style writes and geometry reads can cause layout thrashing.|交替写样式和读几何信息可能导致布局抖动。
lift state up|lɪft steɪt ʌp|状态提升；将共享状态移到共同父组件|Lift state up when two components need the same value.|两个组件需要同一值时，将状态提升。
live region|laɪv ˈriːdʒən|实时区域；辅助技术可以感知内容更新的区域|Use a polite live region to announce new search results.|使用 polite 实时区域播报新的搜索结果。
loading state|ˈloʊdɪŋ steɪt|加载状态；异步操作未完成时界面呈现的状态|Display a loading state while the promise is pending.|Promise 处于 pending 时展示加载状态。
local UI state|ˈloʊkəl ˌjuː ˈaɪ steɪt|局部界面状态；仅由某个界面或组件拥有的交互状态|The panel toggle is local UI state, not server data.|面板开关是局部界面状态，而不是服务端数据。
maintenance cost|ˈmeɪntənəns kɔst|维护成本；长期更新、调试和理解代码所需的成本|We considered maintenance cost before adding another dependency.|新增依赖前，我们考虑了维护成本。
margin|ˈmɑrdʒən|外边距；元素边框之外的空间|The margin is outside the border box.|外边距位于边框盒之外。
margin collapsing|ˈmɑrdʒən kəˈlæpsɪŋ|外边距折叠；特定垂直相邻外边距按规则合并的现象|Margin collapsing may change the vertical spacing between these blocks.|外边距折叠可能改变这些块之间的垂直间距。
markup|ˈmɑrkˌʌp|标记；HTML 等描述文档结构的语法|Render the product name as text rather than markup.|将商品名称渲染为文本而不是标记。
memoization|ˌmɛməˈzeɪʃən|记忆化；复用先前计算或渲染结果以减少重复工作的优化|Memoization is useful only when it saves more work than it adds.|记忆化只有在节省的工作超过其开销时才有价值。
microtask|ˈmaɪkroʊˌtæsk|微任务；任务结束等检查点处理的队列工作|A settled promise schedules its reaction as a microtask.|已敲定的 Promise 将回调安排为微任务。
min-content|mɪn ˈkɑntɛnt|最小内容尺寸；内容在允许换行等约束下所需的内在最小尺寸|A long unbreakable word can increase the min-content width.|一个不可换行的长单词会增加最小内容宽度。
mitigation|ˌmɪtəˈɡeɪʃən|缓解措施；优先减轻问题影响但不一定消除根因的处理|The immediate mitigation stopped older results from replacing newer ones.|即时缓解措施阻止旧结果覆盖新结果。
mock|mɑk|模拟对象或替身；测试中模拟真实依赖行为的代码|Use a mock API to simulate a rejected request.|使用模拟 API 来模拟失败请求。
modal dialog|ˈmoʊdəl ˈdaɪəˌlɑɡ|模态弹窗；打开期间限制背景交互的对话框|The modal dialog must keep background controls non-interactive.|模态弹窗必须使背景控件不可交互。
monotonically increasing|ˌmɑnəˈtɑnɪkli ɪnˈkriːsɪŋ|单调递增的；每次变化都向更大的序号推进|I use a monotonically increasing counter for request IDs.|我使用一个单调递增的计数器生成请求 ID。
native DOM APIs|ˈneɪtɪv dɑm ˌeɪ piː ˈaɪz|原生 DOM 接口；浏览器内建的文档操作 API|I use native DOM APIs to build and update the list.|我使用原生 DOM 接口构建和更新列表。
native semantics|ˈneɪtɪv sɪˈmæntɪks|原生语义；HTML 元素自带的角色及交互含义|A real button provides native semantics that a plain div lacks.|原生按钮具备普通 div 所缺少的语义。
navigation|ˌnævəˈɡeɪʃən|导航；在页面、路由或文档区域之间移动|Update the page title after meaningful route navigation.|在有意义的路由导航后更新页面标题。
network failure|ˈnɛtˌwɝk ˈfeɪljər|网络故障；网络层导致请求无法正常完成的情况|A network failure may cause fetch to reject.|网络故障可能导致 fetch reject。
no-results state|noʊ rɪˈzʌlts steɪt|无结果状态；请求成功但匹配数据为空的界面|Show a no-results state instead of an error for an empty array.|空数组应展示无结果状态，而不是错误。
out of order|aʊt əv ˈɔrdər|乱序；不按发起顺序完成或出现|Requests can finish out of order even with debounce.|即使有防抖，请求也可能乱序完成。
out-of-order|ˌaʊt əv ˈɔrdər|乱序的；修饰不按预期顺序发生的响应等|We wrote an out-of-order response test for the search feature.|我们为搜索功能编写了乱序响应测试。
overflow|ˈoʊvərˌfloʊ|溢出；超出元素可用空间的内容及其 CSS 处理方式（名词）|Inspect the ancestor's overflow setting when sticky positioning fails.|sticky 定位失效时检查祖先的 overflow 设置。
overwrite|ˌoʊvərˈraɪt|覆盖；用新值替换已有数据|An older response must not overwrite the latest result.|旧响应不能覆盖最新结果。
ownership|ˈoʊnərˌʃɪp|所有权/职责归属；负责某项状态、功能或决策的边界|Clear ownership makes it easier to reason about state updates.|清晰的职责归属让状态更新更容易理解。
padding|ˈpædɪŋ|内边距；内容与边框之间的空间|Border-box sizing includes the padding and border in the declared width.|border-box 尺寸将内边距和边框包含在声明宽度中。
pagination|ˌpædʒəˈneɪʃən|分页；按页或游标获取和展示较大的数据集|Reset pagination whenever the search filter changes.|每当搜索筛选条件变化时，重置分页。
parse|pɑrs|解析；将文本或数据转换为可处理的结构|Check the HTTP status before you parse the response body.|解析响应体前先检查 HTTP 状态。
partial failure|ˈpɑrʃəl ˈfeɪljər|部分失败；多步骤操作中只有部分环节失败|Handle partial failure without losing a successful upload.|处理部分失败时，不要丢失已成功上传的文件。
pending|ˈpɛndɪŋ|等待中的；操作尚未完成或 Promise 尚未敲定|Keep the loading indicator visible while the request is pending.|请求尚未完成时保持加载提示可见。
per-iteration|pər ˌɪtəˈreɪʃən|每次迭代的；适用于循环中的独立绑定或操作|A for loop using let can create a per-iteration binding.|使用 let 的 for 循环可以创建每次迭代的独立绑定。
performance trace|pərˈfɔrməns treɪs|性能追踪记录；展示浏览器任务、布局和渲染等时间信息|The performance trace showed a long main-thread task.|性能追踪记录显示了一个耗时的主线程任务。
personally owned|ˈpɝsənəli oʊnd|本人负责的；强调自己而非整个团队承担的职责|I described the feature I personally owned.|我描述了自己负责的功能。
processing state|ˈprɑsɛsɪŋ steɪt|处理状态；服务端异步任务当前进度或结果|The UI tracks the processing state separately from upload progress.|界面将处理状态与上传进度分开跟踪。
profiler|ˈproʊˌfaɪlər|性能分析器；测量程序运行、渲染等开销的工具|Use the React Profiler to see which components rerender.|使用 React Profiler 查看哪些组件重新渲染。
query key|ˈkwɪri kiː|查询键；标识查询及其影响数据结果的参数|The query key must include the active search term.|查询键必须包含当前搜索词。
queue|kjuː|队列；按规则保存等待处理的任务或更新|React processes the updater functions in the state update queue.|React 处理状态更新队列中的 updater 函数。
race condition|reɪs kənˈdɪʃən|竞态条件；结果取决于非确定性的操作完成顺序|A race condition allows a slow request to overwrite a faster one.|竞态条件让慢请求可能覆盖快请求。
regression|rɪˈɡrɛʃən|回归问题；修改导致原本正常的行为失效|The new filter introduced a regression in the empty-result state.|新筛选功能导致无结果状态出现回归问题。
regression test|rɪˈɡrɛʃən tɛst|回归测试；防止已修复问题或既有行为再次被破坏的测试|Add a regression test for the reversed response order.|为响应逆序完成的场景添加回归测试。
reject|rɪˈdʒɛkt|拒绝；使 Promise 进入 rejected 状态，通常表示失败|Reject the promise when the operation fails.|操作失败时 reject 该 Promise。
remaining risk|rɪˈmeɪnɪŋ rɪsk|剩余风险；当前方案尚未覆盖或验证的问题|The main remaining risk is an untested stale response.|主要剩余风险是尚未测试的过时响应。
render milestone|ˈrɛndər ˈmaɪlˌstoʊn|渲染里程碑；页面渲染过程中的关键可观察时点|Compare a render milestone across cold and warm loads.|比较冷加载与热加载中的渲染里程碑。
rendered layout|ˈrɛndərd ˈleɪˌaʊt|渲染后的布局；元素最终的可见位置与尺寸|Describe the rendered layout rather than listing every CSS rule.|描述最终渲染布局，而不是罗列每条 CSS 规则。
reproduce|ˌriːprəˈduːs|复现；通过可重复步骤再次触发问题|I can reproduce the issue with two controlled promises.|我可以用两个可控 Promise 复现这个问题。
request generation|rɪˈkwɛst ˌdʒɛnəˈreɪʃən|请求代次；一次输入或操作对应的请求身份|Identical queries may belong to different request generations.|相同查询文本可能属于不同请求代次。
request ID|rɪˈkwɛst ˌaɪ ˈdiː|请求标识；用于追踪或区分一次请求的值|Each search captures its own request ID.|每次搜索都会捕获自己的请求标识。
requirement ambiguity|rɪˈkwaɪərmənt ˌæmbɪˈɡjuːəti|需求歧义；需求存在多种合理理解但没有定论|We resolved the requirement ambiguity before coding the empty state.|我们在编写空状态前解决了需求歧义。
resolve|rɪˈzɑlv|解决；在 Promise 中表示采用给定值或另一个 Promise 的状态|Resolve the promise with the parsed data after validation.|校验后使用解析数据 resolve Promise。
resolve to|rɪˈzɑlv tuː|解析为/最终得到；面试中询问 Promise 完成时提供的值|Does the promise resolve to an array or an object?|该 Promise 完成时得到数组还是对象？
response envelope|rɪˈspɑns ˈɛnvəˌloʊp|响应外层结构；业务数据与元信息所在的 API 容器|Validate the response envelope before reading its items field.|读取 items 字段前校验响应外层结构。
response shape|rɪˈspɑns ʃeɪp|响应结构；API 返回数据的类型和字段组织|Ask the interviewer to confirm the response shape.|请面试官确认响应结构。
response.ok|rɪˈspɑns dɑt ˌoʊ ˈkeɪ|Fetch Response 的 ok 属性；状态码在 200–299 时为 true|Check response.ok before treating the request as successful.|将请求视为成功前检查 response.ok。
responsibility|rɪˌspɑnsəˈbɪləti|职责；模块、组件或个人应承担的工作|The renderer has one responsibility: displaying the view model.|渲染器只有一项职责：展示视图模型。
retry|ˌriːˈtraɪ|重试；失败后再次尝试操作（动词）|Allow the user to retry a failed request.|允许用户重试失败的请求。
root cause|ruːt kɔz|根因；导致问题发生的底层原因|The root cause was an outdated response updating shared state.|根因是过时响应更新了共享状态。
run to completion|rʌn tə kəmˈpliːʃən|运行至完成；当前 JavaScript 作业不中途被其他作业打断的执行特性|The synchronous script runs to completion before promise reactions execute.|同步脚本运行至完成后，Promise 回调才执行。
safe rendering|seɪf ˈrɛndərɪŋ|安全渲染；将不可信内容按适当上下文处理，避免被执行|Safe rendering treats a product label as plain text.|安全渲染将商品标签作为纯文本处理。
sanitize|ˈsænəˌtaɪz|净化；使用合适的策略移除不安全的 HTML 或数据|Sanitize user-provided HTML before rendering rich text.|渲染富文本前净化用户提供的 HTML。
screen reader|skriːn ˈriːdər|屏幕阅读器；通过语音或盲文等提供界面信息的辅助技术|A screen reader can announce a button's accessible name.|屏幕阅读器可以播报按钮的可访问名称。
scroll container|skroʊl kənˈteɪnər|滚动容器；其内容可以在一定区域中滚动的元素|Inspect the scroll container's height when debugging sticky headers.|排查 sticky header 时检查滚动容器的高度。
sequence|ˈsiːkwəns|序列；按指定顺序排列的操作或编号|Assign a unique sequence number to each request.|为每个请求分配唯一序号。
server state|ˈsɝvər steɪt|服务端状态；由远端系统拥有并同步到客户端的数据|Use a query cache to manage server state.|使用查询缓存管理服务端状态。
server timing|ˈsɝvər ˈtaɪmɪŋ|服务端耗时；服务端处理请求各阶段的测量时间|Server timing helps distinguish backend processing from network latency.|服务端耗时有助于区分后端处理与网络延迟。
settle|ˈsɛtəl|敲定；Promise 从 pending 变为 fulfilled 或 rejected|When the promise settles, check its request identity.|Promise 敲定后检查其请求身份。
shared constraint|ʃɛrd kənˈstreɪnt|共同约束；不同方案都必须考虑的限制条件|Compare the options against a shared constraint such as delivery time.|根据交付时间等共同约束比较方案。
shared renderer|ʃɛrd ˈrɛndərər|共享渲染器；在多个使用场景复用的显示逻辑|The shared renderer receives the same view model in both contexts.|共享渲染器在两个场景中接收相同视图模型。
shrink|ʃrɪŋk|缩小；弹性项目等在空间不足时减小尺寸|The flex item needs permission to shrink below its content size.|弹性项目需要允许缩小到内容尺寸以下。
skip link|skɪp lɪŋk|跳过导航链接；让键盘用户直接到达主要内容的链接|A skip link lets keyboard users bypass repeated navigation.|跳过导航链接让键盘用户跳过重复导航。
source order|sɔrs ˈɔrdər|源码顺序；其他层叠因素相同后用来决定优先级的声明顺序|Source order breaks the tie when the other cascade factors are equal.|其他层叠因素相同时，源码顺序决定胜负。
specificity|ˌspɛsəˈfɪsəti|选择器权重；CSS 层叠中比较选择器的一项优先规则|Specificity is compared only after the relevant earlier cascade factors.|只有比较完前面的相关层叠因素后才比较选择器权重。
specified value|ˈspɛsəˌfaɪd ˈvæljuː|指定值；CSS 在层叠与默认处理后为属性确定的值|The child's specified value can be different from its parent's computed value.|子元素的指定值可以不同于父元素的计算值。
stable ID|ˈsteɪbəl ˌaɪ ˈdiː|稳定标识；同一业务实体在更新时保持不变的 ID|Use a stable ID to distinguish products across refreshes.|使用稳定 ID 区分刷新前后的商品。
stable key|ˈsteɪbəl kiː|稳定键；列表更新时保持同一项身份的键|A stable key helps React preserve the correct component identity.|稳定键帮助 React 保留正确的组件身份。
stable sort|ˈsteɪbəl sɔrt|稳定排序；相等比较结果的元素保持原相对顺序|A stable sort preserves the order of items with equal priorities.|稳定排序保留优先级相同的项目原有顺序。
stakeholder|ˈsteɪkˌhoʊldər|相关方；对功能需求、决策或结果有利益关系的人员|I discussed the empty-query behavior with the product stakeholder.|我与产品相关方讨论了空查询行为。
stale error|steɪl ˈɛrər|过时错误；已失效的旧请求产生的错误|A stale error should not replace the latest successful result.|过时错误不应覆盖最新的成功结果。
stale response|steɪl rɪˈspɑns|过时响应；不再对应当前查询或操作的响应|Ignore the stale response even if its query text matches.|即使查询文本相同，也忽略过时响应。
state ownership|steɪt ˈoʊnərˌʃɪp|状态归属；哪个组件或服务负责状态的真实来源和更新|Define state ownership before introducing a global store.|引入全局状态库前明确状态归属。
state snapshot|steɪt ˈsnæpˌʃɑt|状态快照；某次 React 渲染所读取的状态值|The handler reads the state snapshot from its own render.|处理器读取自己那次渲染的状态快照。
sticky|ˈstɪki|粘性定位；CSS position: sticky 在约束内随滚动表现出吸附行为|The sticky header needs an appropriate scroll container.|粘性定位的页头需要合适的滚动容器。
submission|səbˈmɪʃən|提交；用户确认并发送表单或数据的行为|Should the query run only on form submission?|是否只在表单提交时执行查询？
subscription|səbˈskrɪpʃən|订阅；持续监听外部数据、事件或连接的机制|Close the old subscription before opening a new one.|打开新订阅前关闭旧订阅。
Suspense boundary|səˈspɛns ˈbaʊndəri|Suspense 边界；React 中控制子树挂起时后备界面的边界|A local Suspense boundary keeps the navigation visible.|局部 Suspense 边界让导航保持可见。
synchronization|ˌsɪŋkrənəˈzeɪʃən|同步；让独立状态或系统保持一致的过程|The effect handles synchronization with the external connection.|Effect 负责与外部连接保持同步。
system boundary|ˈsɪstəm ˈbaʊndəri|系统边界；界定模块、服务与外部系统责任的范围|Explain the system boundary before describing your own contribution.|在描述个人贡献前先说明系统边界。
task|tæsk|任务；事件循环调度的一项工作，也可指面试任务|The timeout callback runs in a later task.|timeout 回调在后续任务中执行。
technical decision|ˈtɛknɪkəl dɪˈsɪʒən|技术决策；结合要求、约束和证据作出的技术选择|Describe one technical decision and the reason behind it.|描述一项技术决策及其背后的原因。
textContent|tɛkst ˈkɑntɛnt|DOM 的 textContent 属性；以文本方式读取或设置节点内容|Set textContent instead of inserting untrusted HTML.|设置 textContent，而不是插入不可信 HTML。
trade-off|ˈtreɪdˌɔf|权衡；一个方案在不同目标间的收益与代价|The extra mapping layer is a trade-off for consistent rendering.|额外映射层是为了保持渲染一致性而作出的权衡。
trailing debounce|ˈtreɪlɪŋ diːˈbaʊns|尾部防抖；输入停止指定时间后再执行最后一次操作|A trailing debounce waits until the user stops typing.|尾部防抖等用户停止输入后再执行。
truncate|ˈtrʌŋˌkeɪt|截断；将超出长度或空间的文本限制在指定范围内|Truncate the long title only when the design permits it.|仅在设计允许时截断长标题。
unit test|ˈjuːnɪt tɛst|单元测试；验证独立函数或小模块行为的测试|Write a unit test for the response normalizer.|为响应归一化函数编写单元测试。
untrusted data|ʌnˈtrʌstɪd ˈdeɪtə|不可信数据；未经可信校验的外部输入或响应|Treat every API field used in markup as untrusted data.|将用于标记的每个 API 字段视为不可信数据。
updater function|ʌpˈdeɪtər ˈfʌŋkʃən|更新函数；React 中根据前一个状态计算新状态的函数|Use an updater function to increment the previous count.|使用更新函数递增前一个计数。
verification|ˌvɛrəfəˈkeɪʃən|验证；通过实际检查或测试确认结论或行为|Verification should repeat the original failing scenario.|验证应再次执行最初失败的场景。
vertical slice|ˈvɝtɪkəl slaɪs|纵向切片；贯穿界面、逻辑和数据的一小段完整可用功能|Build a working vertical slice before optimizing the search.|优化搜索前先实现一个可运行的纵向切片。
view model|vjuː ˈmɑdəl|视图模型；为渲染层组织好的展示数据结构|The renderer consumes a view model instead of raw API data.|渲染器使用视图模型，而不是原始 API 数据。
virtualization|ˌvɝtʃuələˈzeɪʃən|虚拟化；列表中仅渲染可见区域附近项目的性能策略|Virtualization can reduce DOM work for long lists.|虚拟化可以减少长列表的 DOM 工作量。
waterfall|ˈwɔtərˌfɔl|请求瀑布；本可并行的请求因依赖顺序而串行启动|Start independent requests in parallel to avoid a waterfall.|并行启动独立请求以避免请求瀑布。
`.trim();

const pronunciation: Record<string, string> = {
  "HTTP status": "H T T P status",
  "local UI state": "local U I state",
  "native DOM APIs": "native DOM A P I's",
  "request ID": "request I D",
  "stable ID": "stable I D",
  "response.ok": "response dot O K",
  textContent: "text content",
};
const lexicon = new Map<string, VocabularyDetail>();
for (const row of rows.split("\n")) {
  const parts = row.split("|");
  if (parts.length !== 5) throw Error("Malformed vocabulary row: " + row);
  const [term, ipa, meaning, example, exampleZh] = parts;
  if (lexicon.has(term)) throw Error("Duplicate vocabulary: " + term);
  lexicon.set(term, {
    term,
    ipa: "/" + ipa + "/",
    meaning,
    example,
    exampleZh,
    ...(pronunciation[term] ? { speech: pronunciation[term] } : {}),
  });
}
export function vocabularyDetails(words: string[]): VocabularyDetail[] {
  return words.map((term) => {
    const detail = lexicon.get(term);
    if (!detail) throw Error("Missing vocabulary: " + term);
    return { ...detail };
  });
}
export function vocabularyDraft(before: Library): Patch {
  if (before.revision !== 4 || before.items.length !== 232)
    throw Error("Expected reviewed v3.3 release");
  const items = before.items.filter((e) => e.q.speaking);
  if (items.length !== 51) throw Error("Unexpected speaking bank");
  return {
    base: before.revision,
    reason: "v3.3.1：口语词汇 IPA、技术语境释义和原创双语例句（保留掌握度）",
    changes: items.map(({ q, version }) => ({
      id: q.id,
      version,
      impact: "minor",
      set: {
        speaking: {
          ...q.speaking!,
          vocabularyDetails: vocabularyDetails(q.speaking!.vocabulary),
        },
      },
    })),
  };
}
