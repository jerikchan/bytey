import {
  speakingCategoryLabels,
  speakingCategorySchema,
  type SpeakingQuestion,
  type VocabularyDetail,
} from "../../../../../packages/contracts/speaking-question";
const emptyDetail = (term: string): VocabularyDetail => ({
  term,
  ipa: "",
  meaning: "",
  example: "",
  exampleZh: "",
});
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
              (() => {
                const list = e.target.value.split("\n");
                onChange({
                  ...value,
                  [key]: list,
                  ...(key === "vocabulary" && value.vocabularyDetails
                    ? {
                        vocabularyDetails: list.map(
                          (term) =>
                            value.vocabularyDetails!.find(
                              (d) => d.term === term,
                            ) ?? emptyDetail(term),
                        ),
                      }
                    : {}),
                });
              })()
            }
          />
        </label>
      ))}
      {value.vocabularyDetails ? (
        <>
          <h4>词汇学习内容</h4>
          {value.vocabularyDetails.map((detail, i) => (
            <fieldset key={i}>
              <legend>{detail.term || "未填写词汇"}</legend>
              {(
                [
                  ["ipa", "美式 IPA（包含斜杠）"],
                  ["meaning", "中文技术语境释义"],
                  ["example", "英文例句"],
                  ["exampleZh", "例句中文翻译"],
                  ["speech", "朗读文本（可选，适用于缩写或代码）"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <textarea
                    rows={key === "example" || key === "exampleZh" ? 2 : 1}
                    value={detail[key] ?? ""}
                    onChange={(e) => {
                      const text = e.target.value;
                      const next = { ...detail, [key]: text };
                      if (key === "speech" && !text) delete next.speech;
                      onChange({
                        ...value,
                        vocabularyDetails: value.vocabularyDetails!.map(
                          (d, j) => (i === j ? next : d),
                        ),
                      });
                    }}
                  />
                </label>
              ))}
            </fieldset>
          ))}
        </>
      ) : (
        <button
          onClick={() =>
            onChange({
              ...value,
              vocabularyDetails: value.vocabulary.map(emptyDetail),
            })
          }
        >
          补充详细词汇
        </button>
      )}
      <button onClick={() => onChange(undefined)}>移除口语 Rubric</button>
    </fieldset>
  );
}
