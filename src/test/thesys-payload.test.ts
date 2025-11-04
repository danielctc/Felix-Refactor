import { describe, expect, it } from "vitest";

import {
  buildThesysMessages,
  buildThesysPayload,
  serializeControlFrame,
} from "../../supabase/functions/c1/payload.ts";

describe("Thesys payload builder", () => {
  it("serializes the control frame and includes both system messages", () => {
    const messages = buildThesysMessages({
      prompt: "Generate a dashboard",
      systemPrompt: "You are a UI agent",
      controlFrame: { tools: ["search"], version: 1 },
    });

    expect(messages).toHaveLength(3);
    expect(messages[0]).toEqual({
      role: "system",
      content: "You are a UI agent",
    });
    expect(messages[1]).toEqual({
      role: "system",
      name: "control_frame",
      content: JSON.stringify({ tools: ["search"], version: 1 }),
    });
    expect(messages[2]).toEqual({ role: "user", content: "Generate a dashboard" });
  });

  it("provides the tools list on the payload", () => {
    const payload = buildThesysPayload({
      model: "model-id",
      prompt: "Generate a dashboard",
      systemPrompt: "You are a UI agent",
      controlFrame: "{\"rules\":[\"A\"]}",
      tools: [{ name: "tool-a" }, { name: "tool-b" }],
    });

    expect(payload.tools).toEqual([{ name: "tool-a" }, { name: "tool-b" }]);
    expect(payload.messages[1]).toMatchObject({ name: "control_frame" });
  });

  it("falls back to an empty control frame when undefined", () => {
    expect(serializeControlFrame(undefined)).toBe("{}");
    expect(serializeControlFrame("   ")).toBe("{}");

    const payload = buildThesysPayload({
      model: "model-id",
      prompt: "Generate a dashboard",
      systemPrompt: "You are a UI agent",
      tools: [],
    });

    expect(payload.messages[1].content).toBe("{}");
  });
});
