// Asks npm (its configuration, proxy and retries) and answers with the JSON object it prints.
import { execFile } from 'node:child_process';
import { parseJsonObject, type JsonObject } from './json.ts';

const TIMEOUT_MS = 120_000;
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;

export function npmJson(args: readonly string[]): Promise<JsonObject> {
  return new Promise((resolve, reject) => {
    execFile(
      'npm',
      [...args, '--json'],
      { timeout: TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES },
      (error, stdout, stderr) => {
        // `npm audit` ends with 1 when it finds something; what counts is whether it answered.
        if (stdout.trim() === '') {
          reject(new Error(`npm ${args.join(' ')}: ${stderr.trim()}`, { cause: error }));
          return;
        }
        try {
          resolve(parseJsonObject(stdout, `npm ${args.join(' ')}`));
        } catch (parseError) {
          reject(parseError instanceof Error ? parseError : new Error(String(parseError)));
        }
      },
    );
  });
}
