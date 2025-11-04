import { describe, expect, it } from "vitest";

import { applyControlFrameTemplate, buildThesysMessages } from "../control-frame";

describe("applyControlFrameTemplate", () => {
  it("replaces placeholders with runtime variables", () => {
    const template = {
      instruction: "Use slug {{slug}} for {{report_type}}",
      metadata: ["{{tenant_id}}", "static"],
    };

    const result = applyControlFrameTemplate(template, {
      slug: "acme",
      report_type: "vendor",
      tenant_id: "tenant-123",
    });

    expect(result).toEqual({
      instruction: "Use slug acme for vendor",
      metadata: ["tenant-123", "static"],
    });
  });

  it("omits unknown runtime variables", () => {
    const template = "Missing {{unknown}} value";
    const result = applyControlFrameTemplate(template, {});

    expect(result).toBe("Missing  value");
  });
});

describe("buildThesysMessages", () => {
  it("orders system, control frame, and user messages", () => {
    const messages = buildThesysMessages("system", { route: "beta" }, "user prompt");

    expect(messages).toHaveLength(3);
    expect(messages[0]).toEqual({ role: "system", content: "system" });
    expect(messages[1]).toEqual({
      role: "system",
      name: "control_frame",
      content: JSON.stringify({ route: "beta" }),
    });
    expect(messages[2]).toEqual({ role: "user", content: "user prompt" });
  });

  it("omits control frame message when not provided", () => {
    const messages = buildThesysMessages("system", null, "user prompt");

    expect(messages).toEqual([
      { role: "system", content: "system" },
      { role: "user", content: "user prompt" },
    ]);
  });
});
