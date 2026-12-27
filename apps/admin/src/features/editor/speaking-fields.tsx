import {
  speakingCategoryLabels,
  speakingCategorySchema,
  type SpeakingQuestion,
} from "../../../../../packages/contracts/speaking-question";
export function SpeakingFields({
  value,
  onChange,
}: {
  value?: SpeakingQuestion;
  onChange: (q?: SpeakingQuestion) => void;
}) {
  if (!value)
    return (
      <button
        onClick={() =>
          onChange({
            category: "technical",
            seconds: 45,
            repeat: "",
            keyPoints: ["", ""],
            alternatives: [""],
            vocabulary: ["", ""],
          })
        }
      >
        添加口语评分标准
      </button>
    );
  return (
    <fieldset>
      <legend>口语分类与逐题 Rubric</legend>
      <div className="grid">
        <label>
          口语分类
          <select
            value={value.category}
            onChange={(e) =>
              onChange({
                ...value,
                category: e.target.value as SpeakingQuestion["category"],
              })
            }
          >
            {speakingCategorySchema.options.map((c) => (
              <option key={c} value={c}>
                {speakingCategoryLabels[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          建议回答秒数
          <input
            type="number"
            min={15}
            max={120}
            value={value.seconds}
            onChange={(e) => onChange({ ...value, seconds: +e.target.value })}
          />
        </label>
      </div>
      <label>
        独立跟读短句（最多 32 词）
        <textarea
          rows={2}
          value={value.repeat}
          onChange={(e) => onChange({ ...value, repeat: e.target.value })}
        />
      </label>
      {(
        [
          ["keyPoints", "关键评分点（2–5 项，每行一项）"],
          ["alternatives", "可接受替代答案方向（1–4 项）"],
          ["vocabulary", "英语核心词汇（2–6 项）"],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          {label}
          <textarea
            rows={4}
            value={value[key].join("\n")}
            onChange={(e) =>
              onChange({ ...value, [key]: e.target.value.split("\n") })
            }
          />
        </label>
      ))}
      <button onClick={() => onChange(undefined)}>移除口语 Rubric</button>
    </fieldset>
  );
}
