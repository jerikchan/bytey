import { z } from "zod";
export const karatGroupSchema = z.enum([
  "html-css",
  "native-js",
  "react",
  "debug",
  "communication",
  "projects",
]);
export type KaratGroup = z.infer<typeof karatGroupSchema>;
export const karatGroups: {
  id: KaratGroup;
  title: string;
  description: string;
}[] = [
  {
    id: "html-css",
    title: "HTML / CSS 阅读",
    description: "层叠、最终颜色、盒模型、Sticky、语义化与无障碍",
  },
  {
    id: "native-js",
    title: "原生 JS · 产品搜索",
    description: "API、状态、Promise、竞态、事件、分页与安全渲染",
  },
  {
    id: "react",
    title: "React 技术问答",
    description: "状态、Effect、组件通信、数据获取与性能",
  },
  {
    id: "debug",
    title: "Debug / Code Review",
    description: "复现、验证、测试边界与定位原因",
  },
  {
    id: "communication",
    title: "英文面试沟通",
    description: "澄清需求、边写边解释、验证与复盘",
  },
  {
    id: "projects",
    title: "个人经历与贡献",
    description: "用真实项目、个人职责和证据回答",
  },
];
export const karatSchema = z.strictObject({
  groups: z
    .array(z.strictObject({ id: karatGroupSchema, rank: z.int().positive() }))
    .min(1)
    .max(6)
    .refine((x) => new Set(x.map((g) => g.id)).size === x.length),
  evidence: z.enum(["personal-feedback", "source-aligned", "practice"]),
});
export const evidenceLabels = {
  "personal-feedback": "面试反馈考点",
  "source-aligned": "公开资料关联",
  practice: "延伸训练",
} as const;
