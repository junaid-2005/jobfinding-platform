/** Escape LIKE wildcards so input like "100%" or "a_b" matches literally. */
export const escapeLike = (value) => String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`);
