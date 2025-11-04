export interface BuildThesysPayloadOptions {
  readonly prompt: string;
  readonly systemPrompt: string;
  readonly controlFrame?: unknown;
  readonly tools: unknown[];
  readonly model: string;
}

export interface ThesysMessage {
  readonly role: "system" | "user";
  readonly content: string;
  readonly name?: string;
}

const EMPTY_CONTROL_FRAME = "{}";

export function serializeControlFrame(controlFrame: unknown): string {
  if (typeof controlFrame === "string") {
    const trimmed = controlFrame.trim();
    return trimmed.length > 0 ? trimmed : EMPTY_CONTROL_FRAME;
  }

  if (controlFrame === undefined || controlFrame === null) {
    return EMPTY_CONTROL_FRAME;
  }

  try {
    return JSON.stringify(controlFrame);
  } catch (_error) {
    return EMPTY_CONTROL_FRAME;
  }
}

export function buildThesysMessages(options: {
  readonly prompt: string;
  readonly systemPrompt: string;
  readonly controlFrame?: unknown;
}): ThesysMessage[] {
  return [
    { role: "system", content: options.systemPrompt },
    {
      role: "system",
      name: "control_frame",
      content: serializeControlFrame(options.controlFrame),
    },
    { role: "user", content: options.prompt },
  ];
}

export function buildThesysPayload(
  options: BuildThesysPayloadOptions,
): {
  readonly model: string;
  readonly messages: ThesysMessage[];
  readonly tools: unknown[];
  readonly stream: false;
} {
  return {
    model: options.model,
    messages: buildThesysMessages({
      prompt: options.prompt,
      systemPrompt: options.systemPrompt,
      controlFrame: options.controlFrame,
    }),
    tools: options.tools,
    stream: false,
  } as const;
}
