import { dedent } from "ts-dedent";

export function objectKeys<T extends Record<string, unknown>>(
  obj: T
): (keyof T & string)[] {
  return Object.keys(obj) as (keyof T & string)[];
}

export function invert<T extends Record<string, string>>(
  obj: T
): Partial<{
  [K in T[keyof T]]: { [P in keyof T]: K extends T[P] ? P : never }[keyof T];
}> {
  const result: Partial<{
    [K in T[keyof T]]: { [P in keyof T]: K extends T[P] ? P : never }[keyof T];
  }> = {};
  for (const key in obj) {
    const value = obj[key];
    if (value !== undefined) {
      result[value] = key;
    }
  }
  return result;
}

/**
 * d stands for dedent.
 * it allow us to indent html in template literals without affecting the output
 */
export const d = dedent;

/**
 * Check if an array contains a string.
 * Type guard the string if it does.
 */
export const has = (
  array: unknown[],
  item: string
): item is Extract<(typeof array)[number], string> => array.includes(item);

/**
 * Bounded least-recently-used cache backed by Map insertion order.
 */
export class LruCache<K, V> {
  private readonly cache = new Map<K, V>();

  constructor(private readonly maxSize: number) {
    if (!Number.isInteger(maxSize) || maxSize < 1) {
      throw new RangeError(
        `LruCache maxSize must be a positive integer, got ${maxSize}`
      );
    }
  }

  get size(): number {
    return this.cache.size;
  }

  get(key: K): V | undefined {
    if (!this.cache.has(key)) {
      return undefined;
    }
    const value = this.cache.get(key) as V;
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value as K;
      this.cache.delete(oldestKey);
    }
    this.cache.set(key, value);
  }

  clear(): void {
    this.cache.clear();
  }
}
