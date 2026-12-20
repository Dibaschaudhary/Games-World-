export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function generateUniqueSlug(
  baseText: string,
  existsFn: (candidate: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(baseText) || 'game';
  let candidate = base;
  let counter = 2;

  while (await existsFn(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
    if (counter > 500) {
      candidate = `${base}-${Date.now()}`;
      break;
    }
  }

  return candidate;
}
