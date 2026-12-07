import type { KeyboardEvent } from "react";

export function saveOnEnter(event: KeyboardEvent<HTMLElement>, save: () => void) {
  if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing ||
      event.repeat || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
  if (!(event.target instanceof Element) || !event.currentTarget.contains(event.target) ||
      event.target.closest("button, [role=button], a, select, [role=slider], dialog, [contenteditable], input[type]:not([type=text])")) return;
  event.preventDefault();
  save();
}
