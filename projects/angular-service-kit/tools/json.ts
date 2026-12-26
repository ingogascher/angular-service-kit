// JSON from outside is checked where it enters, never asserted.
import { existsSync, readFileSync } from 'node:fs';

export type JsonObject = Readonly<Record<string, unknown>>;

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJsonObject(content: string, source: string): JsonObject {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch (error) {
    throw new Error(`${source}: not valid JSON`, { cause: error });
  }
  if (!isJsonObject(value)) {
    throw new Error(`${source}: a JSON object is expected`);
  }
  return value;
}

export function readJsonObject(path: string): JsonObject {
  return parseJsonObject(readFileSync(path, 'utf8'), path);
}

/** The entries of an object whose values are strings; everything else is left out. */
export function stringEntries(value: unknown): Record<string, string> {
  if (!isJsonObject(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

/** Exceptions of a check: key -> reason. No file means no exceptions; an exception without a reason is an error. */
export function readExceptions(path: string): Record<string, string> {
  if (!existsSync(path)) {
    return {};
  }
  const content = readJsonObject(path);
  const exceptions = stringEntries(content);
  for (const key of Object.keys(content)) {
    if ((exceptions[key] ?? '').trim() === '') {
      throw new Error(`${path}: "${key}" has no reason`);
    }
  }
  return exceptions;
}
