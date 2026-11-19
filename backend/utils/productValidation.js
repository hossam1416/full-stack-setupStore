// Product validation with messages that say exactly what is wrong.
// Every function returns an error message, or null when the input is valid.

const isEmpty = (value) => value === undefined || value === null || value === "";

// Checks product specs against the specifications its category defines
export const getSpecsError = (specs, specifications) => {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return "Specs must be an object";
  }

  const byName = new Map(specifications.map((s) => [s.name, s]));

  for (const [name, value] of Object.entries(specs)) {
    const spec = byName.get(name);

    if (!spec) {
      return `Unknown specification "${name}" for this category`;
    }

    // Empty values are allowed: a spec can stay unfilled
    if (isEmpty(value)) continue;

    if (spec.type === "number" && !Number.isFinite(value)) {
      return `"${name}" must be a number`;
    }

    if (spec.type === "text" && typeof value !== "string") {
      return `"${name}" must be text`;
    }

    if (spec.type === "select" && !spec.options.includes(value)) {
      return `"${name}" must be one of: ${spec.options.join(", ")}`;
    }

    if (
      spec.type === "multiselect" &&
      (!Array.isArray(value) || !value.every((item) => spec.options.includes(item)))
    ) {
      return `"${name}" must be a list of: ${spec.options.join(", ")}`;
    }
  }

  return null;
};

// Checks the basic product fields.
// partial = true for updates: missing fields are fine, present ones must be valid.
export const getProductFieldsError = (body, { partial = false } = {}) => {
  const { name, description, price, stock, brand, images } = body;
  const has = (value) => value !== undefined;

  if (has(name) || !partial) {
    if (typeof name !== "string" || !name.trim()) return "Product name is required";
  }

  if (has(description) || !partial) {
    if (typeof description !== "string" || !description.trim()) {
      return "Product description is required";
    }
  }

  if (has(price) || !partial) {
    if (!Number.isFinite(price) || price < 0) return "Price must be a number of 0 or more";
  }

  if (has(stock) && (!Number.isInteger(stock) || stock < 0)) {
    return "Stock must be a whole number of 0 or more";
  }

  if (has(brand) && typeof brand !== "string") {
    return "Brand must be text";
  }

  if (has(images) && (!Array.isArray(images) || !images.every((i) => typeof i === "string"))) {
    return "Images must be a list of URLs";
  }

  return null;
};
