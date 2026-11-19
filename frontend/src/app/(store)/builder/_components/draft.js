// The build being put together, saved in the browser so leaving the page doesn't lose it.
// { cpu: product, motherboard: product, ... }
// Used by the builder pages (and later by "Customize" / "Open in builder").
const KEY = "builderDraft";

export function readDraft() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export function saveDraft(parts) {
  try {
    localStorage.setItem(KEY, JSON.stringify(parts));
  } catch {
    // storage blocked (private mode...): the draft just isn't remembered
  }
}

// { cpu: product, ... } -> { cpu: id, ... }, what the API expects
export const toComponents = (parts) =>
  Object.fromEntries(Object.entries(parts).map(([slot, product]) => [slot, product._id]));
