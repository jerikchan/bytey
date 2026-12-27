import { writeFileSync } from "node:fs";
import { z } from "zod";
import { patchSchema } from "../packages/contracts/bank";
import { cardSchema } from "../packages/contracts/contracts";
const root = "./apps/web/public/";
const ref = (name: string) => ({ $ref: "#/components/schemas/" + name });
const integer = { type: "integer", minimum: 1 },
  string = { type: "string" };
function obj(properties: Record<string, unknown>, optional: string[] = []) {
  return {
    type: "object",
    required: Object.keys(properties).filter((k) => !optional.includes(k)),
    properties,
  };
}
const receipt = obj({
  base: integer,
  previewId: { type: "string", format: "uuid" },
});
const result = obj({
  revision: integer,
  total: integer,
  rollback: { type: ["integer", "null"] },
});
const operation = (
  name: string,
  scope: string,
  summary: string,
  response: unknown,
  body?: unknown,
  parameters?: unknown[],
) => ({
  operationId: name,
  summary,
  description: "Required permission: " + scope,
  parameters,
  ...(body
    ? {
        requestBody: {
          required: true,
          content: { "application/json": { schema: body } },
        },
      }
    : {}),
  responses: {
    200: {
      description: "OK",
      content: { "application/json": { schema: response } },
    },
    ...Object.fromEntries(
      Object.entries({
        400: "Invalid JSON",
        401: "Invalid or expired token",
        403: "Scope or environment denied",
        409: "Stale revision or expired receipt",
        413: "Split the batch",
        422: "Review validation issues",
      }).map(([status, description]) => [status, { description }]),
    ),
  },
});
const api = {
  openapi: "3.1.0",
  info: {
    title: "Bytey staging question bank",
    version: "1.3.1",
    description:
      "Use staging only. Read /bank-guide.md before modifying a release.",
  },
  servers: [{ url: "https://bytey-staging.jerikchan.workers.dev/api/bank/v1" }],
  security: [{ agent: [] }],
  components: {
    securitySchemes: { agent: { type: "http", scheme: "bearer" } },
    schemas: {
      Patch: z.toJSONSchema(patchSchema, {
        io: "input",
        unrepresentable: "any",
      }),
      Question: z.toJSONSchema(cardSchema, { unrepresentable: "any" }),
      Rollback: {
        ...obj({ base: integer, target: integer, reason: string }),
        additionalProperties: false,
      },
      Receipt: receipt,
      Result: result,
      Preview: {
        ...obj({
          base: integer,
          previewId: string,
          expires: integer,
          operation: { enum: ["publish", "rollback"] },
          diff: { type: "array", items: { type: "object" } },
          affected: { type: "object" },
        }),
      },
    },
  },
  paths: {
    "/export": {
      get: operation(
        "exportBank",
        "read",
        "Get a release or one question and its inbound links",
        {
          oneOf: [
            obj({
              base: integer,
              q: ref("Question"),
              version: integer,
              referencedBy: { type: "array", items: string },
            }),
            obj(
              {
                revision: integer,
                units: { type: "array", items: { type: "object" } },
                items: {
                  type: "array",
                  items: obj({
                    q: ref("Question"),
                    version: integer,
                    epoch: integer,
                    slot: { type: "integer" },
                  }),
                },
                priority: { type: "array", items: string },
                phrases: { type: "array", items: string },
                archived: { type: "array", items: string },
              },
              ["archived"],
            ),
          ],
        },
        undefined,
        [{ name: "id", in: "query", required: false, schema: string }],
      ),
    },
    "/releases": {
      get: operation("listReleases", "read", "Latest 100 releases", {
        type: "array",
        items: { type: "object" },
      }),
    },
    "/preview": {
      post: operation(
        "previewChanges",
        "preview",
        "Validate and freeze an edit or rollback for 15 minutes",
        ref("Preview"),
        { oneOf: [ref("Patch"), ref("Rollback")] },
      ),
    },
    "/publish": {
      post: operation(
        "publishQuestions",
        "publish",
        "Publish a reviewed immutable preview",
        ref("Result"),
        ref("Receipt"),
      ),
    },
    "/rollback": {
      post: operation(
        "rollbackQuestions",
        "rollback",
        "Restore a reviewed prior release as a new revision",
        ref("Result"),
        ref("Receipt"),
      ),
    },
  },
};
writeFileSync(root + "openapi.json", JSON.stringify(api, null, 2) + "\n");
