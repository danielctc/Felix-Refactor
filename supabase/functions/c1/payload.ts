export interface BuildThesysPayloadOptions {
  readonly prompt: string;
  readonly systemPrompt: string;
  readonly controlFrame?: unknown;
  readonly model: string;
  readonly includeControlFrame?: boolean;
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
  readonly includeControlFrame?: boolean;
}): ThesysMessage[] {
  const messages: ThesysMessage[] = [
    { role: "system", content: options.systemPrompt },
  ];

  if (options.includeControlFrame ?? true) {
    messages.push({
      role: "system",
      name: "control_frame",
      content: serializeControlFrame(options.controlFrame),
    });
  }

  messages.push({ role: "user", content: options.prompt });

  return messages;
}

export function buildThesysPayload(
  options: BuildThesysPayloadOptions,
): {
  readonly model: string;
  readonly messages: ThesysMessage[];
  readonly stream: false;
} {
  return {
    model: options.model,
    messages: buildThesysMessages({
      prompt: options.prompt,
      systemPrompt: options.systemPrompt,
      controlFrame: options.controlFrame,
      includeControlFrame: options.includeControlFrame,
    }),
    stream: false,
  } as const;
}
