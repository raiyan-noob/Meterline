import { describe, expect, it } from "vitest";
import {
  ALLOWED_MODEL_IDS,
  INTAKE_PROMPT_VERSION,
  INTAKE_RESPONSE_JSON_SCHEMA,
  buildIntakeSystemPrompt,
} from "@/lib/intake/prompt";
import { INFERABLE_FIELDS } from "@/lib/intake/schema";
import { MODEL_CATALOG } from "@/lib/pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/types";

describe("intake system prompt and response schema", () => {
  it("injects every catalog model id and leaves no template placeholders", () => {
    const prompt = buildIntakeSystemPrompt();

    expect(INTAKE_PROMPT_VERSION).toBe("v2");
    expect(prompt).not.toContain("{{");
    expect(prompt).not.toContain("}}");

    for (const model of MODEL_CATALOG) {
      expect(prompt).toContain(model.id);
      expect(prompt).toContain(model.provider);
    }

    for (const task of TASK_TYPES) {
      expect(prompt).toContain(task);
    }
    for (const quality of QUALITY_REQUIREMENTS) {
      expect(prompt).toContain(quality);
    }
    for (const field of INFERABLE_FIELDS) {
      expect(prompt).toContain(field);
    }
  });

  it("keeps Gemini responseSchema enums in sync with catalog and Zod types", () => {
    const lineProps = INTAKE_RESPONSE_JSON_SCHEMA.properties.lines.items.properties;

    expect(ALLOWED_MODEL_IDS).toEqual(MODEL_CATALOG.map((m) => m.id));
    expect(lineProps.modelId.nullable).toBe(true);
    expect(lineProps.modelId.enum).toEqual(ALLOWED_MODEL_IDS);
    expect(lineProps.taskType.enum).toEqual([...TASK_TYPES]);
    expect(lineProps.qualityRequirement.enum).toEqual([...QUALITY_REQUIREMENTS]);
    expect(lineProps.inferred.items.enum).toEqual([...INFERABLE_FIELDS]);
  });
});
