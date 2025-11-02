import { fireEvent } from "@testing-library/react";

type TargetElement = Element & { value?: string };

type UserEventApi = {
  click: (element: Element) => Promise<void>;
  type: (element: Element, text: string) => Promise<void>;
  clear: (element: Element) => Promise<void>;
};

const flushMicrotask = () => new Promise<void>((resolve) => queueMicrotask(resolve));

const resolveTarget = (element: Element): TargetElement => element as TargetElement;

const createUserEvent = (): UserEventApi => ({
  async click(element) {
    fireEvent.click(element);
    await flushMicrotask();
  },
  async type(element, text) {
    const target = resolveTarget(element);
    const currentValue = target.value ?? "";
    let nextValue = currentValue;

    for (const char of text) {
      nextValue += char;
      fireEvent.change(element, { target: { value: nextValue } });
      await flushMicrotask();
    }
  },
  async clear(element) {
    fireEvent.change(element, { target: { value: "" } });
    await flushMicrotask();
  },
});

const defaultUserEvent = createUserEvent();

const userEvent = Object.assign({}, defaultUserEvent, {
  setup: createUserEvent,
});

export type { UserEventApi };
export { createUserEvent };
export default userEvent;
