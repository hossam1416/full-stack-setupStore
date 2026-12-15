// save the build in the browser so it's not lost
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
    // localStorage can be blocked
  }
}

// the API needs only the ids
export const toComponents = (parts) =>
  Object.fromEntries(Object.entries(parts).map(([slot, product]) => [slot, product._id]));
