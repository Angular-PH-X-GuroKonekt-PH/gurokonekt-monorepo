/** True when every row passes and at least one has a value (web page canProceed checks). */
export function isTextListValid(items: string[], required: boolean): boolean {
  const filled = items.map((item) => item.trim()).filter(Boolean);
  if (required && !filled.length) return false;
  return filled.every((item) => item.length >= 2) && (required ? items.every((i) => i.trim().length >= 2) : true);
}
