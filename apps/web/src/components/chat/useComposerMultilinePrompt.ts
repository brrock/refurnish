import { useRef, useState } from "react";
import { observeResize } from "../../lib/observeResize";

/** `pre` is here so a code block beside a paragraph counts as a second block. */
const TEXT_BLOCKS = "p, h1, h2, h3, h4, h5, h6, pre";

function measureComposerMultilinePrompt(body: HTMLElement): boolean | null {
  const editor = body.querySelector<HTMLElement>('[data-testid="composer-editor"]');
  if (!editor || editor.clientWidth === 0) return null;

  const bodyStyle = getComputedStyle(body);
  const expandedWidth =
    body.clientWidth -
    Number.parseFloat(bodyStyle.paddingLeft) -
    Number.parseFloat(bodyStyle.paddingRight);
  // A context chip can make a single line a few pixels taller than the line height.
  const singleLineMaxHeight = Number.parseFloat(getComputedStyle(editor).lineHeight) * 1.5;
  const range = document.createRange();
  // A block is as wide as the editor, so its own box says nothing about the text. Measure the
  // inline content of a lone paragraph or heading, also inside a list or quote, in both layouts.
  const root = editor.childElementCount === 1 ? editor.firstElementChild : null;
  const textBlocks = root?.matches(TEXT_BLOCKS) ? [root] : root?.querySelectorAll(TEXT_BLOCKS);
  const textBlock = textBlocks?.length === 1 ? textBlocks[0] : null;
  if (root instanceof HTMLElement && textBlock instanceof HTMLElement) {
    range.selectNodeContents(textBlock);
    const bounds = range.getBoundingClientRect();
    if (bounds.height > singleLineMaxHeight) return true;
    // Set when the theme moves the actions below a wrapped prompt: the text has to fit beside
    // them again, along with its list or quote indent, before they move back up.
    const inlineGutter = Number.parseFloat(bodyStyle.getPropertyValue("--composer-inline-gutter"));
    if (!Number.isFinite(inlineGutter)) return bounds.width > expandedWidth + 1;
    const actions = body.parentElement?.querySelector<HTMLElement>("[data-chat-composer-actions]");
    const indent = root.offsetWidth - textBlock.offsetWidth;
    const compactWidth = body.clientWidth - inlineGutter - (actions?.offsetWidth ?? 0);
    return bounds.width + indent > compactWidth;
  }
  range.selectNodeContents(editor);
  const bounds = range.getBoundingClientRect();

  // Measure against expanded width to prevent inline actions oscillating collapse.
  return bounds.height > singleLineMaxHeight || bounds.width > expandedWidth + 1;
}

/** Whether the prompt wraps, and the ref callback that measures it on the composer body. */
export function useComposerMultilinePrompt(): readonly [
  boolean,
  (body: HTMLElement | null) => (() => void) | undefined,
] {
  const [isMultiline, setIsMultiline] = useState(false);
  const measuredMultiline = useRef(false);
  const observeBody = (body: HTMLElement | null) => {
    if (!body) return;
    // Measuring reads layout, so one measurement per frame runs after all of the frame's DOM
    // writes instead of forcing a layout after each mutation.
    let frame: number | null = null;
    const measure = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const next = measureComposerMultilinePrompt(body);
        if (next === null || next === measuredMultiline.current) return;
        measuredMultiline.current = next;
        setIsMultiline(next);
      });
    };
    measure();
    const editor = body.querySelector<HTMLElement>('[data-testid="composer-editor"]');
    const actions = body.parentElement?.querySelector<HTMLElement>("[data-chat-composer-actions]");
    const observed = [body];
    if (editor) observed.push(editor);
    if (actions) observed.push(actions);
    const stopObserving = observeResize(observed, measure);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(body, { childList: true, characterData: true, subtree: true });
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      stopObserving();
      mutationObserver.disconnect();
    };
  };
  return [isMultiline, observeBody] as const;
}
