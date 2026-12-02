import slugifyText from "slugify";

// Pure functions with no Medusa imports, safe to use anywhere (workflows,
// API routes, scripts) through "@topo-js/medusa-plugin-ascii-handles/utils".

/** "Œnobiol Sol & Piel 100%" -> "oenobiol-sol-piel-100" */
export const slugify = (text: string) =>
  // Every non-letter is a separator first: slugify's strict mode would glue
  // "50ml_+_regalo" into "50mlregalo" and spell "%" as "percent".
  slugifyText(text.replace(/[^\p{L}\p{N}]+/gu, " "), {
    lower: true,
    strict: true,
  });

/**
 * "x-cápsulas" -> "x-capsulas"; null when the handle is already plain a-z, 0-9 and
 * hyphens (or nothing is left of it). A taken result gets "-2", "-3"...
 */
export const asciiHandle = (handle: string, taken: Set<string>) => {
  const base = slugify(handle);
  if (!base || base === handle) {
    return null;
  }

  let candidate = base;
  for (let n = 2; taken.has(candidate); n++) {
    candidate = `${base}-${n}`;
  }

  return candidate;
};
