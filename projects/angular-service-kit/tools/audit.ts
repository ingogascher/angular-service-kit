// Known vulnerabilities in every dependency, development tools included. Each one without a fix is excepted on its own,
// with a reason, in audit-exceptions.json (advisory -> reason); an exception nothing needs any more is reported too.
import { join } from 'node:path';
import { isJsonObject, readExceptions, type JsonObject } from './json.ts';
import type { CheckedProject } from './npm.ts';

const EXCEPTIONS_FILE = 'audit-exceptions.json';

interface Advisory {
  readonly id: string;
  readonly description: string;
}

/** `via` of a vulnerable package lists its own advisories as objects and the packages it inherits from as names. */
function toAdvisory(via: unknown): Advisory[] {
  if (!isJsonObject(via)) {
    return [];
  }
  const url = String(via['url']);
  return [
    {
      id: url.slice(url.lastIndexOf('/') + 1),
      description: `${String(via['name'])} ${String(via['range'])} (${String(via['severity'])}): ${String(via['title'])} ${url}`,
    },
  ];
}

function advisoriesOf(report: JsonObject): Map<string, string> {
  const vulnerabilities = report['vulnerabilities'];
  if (!isJsonObject(vulnerabilities)) {
    throw new Error(`npm audit gave no report: ${JSON.stringify(report)}`);
  }
  const advisories = Object.values(vulnerabilities)
    .filter(isJsonObject)
    .flatMap((vulnerability) => vulnerability['via'])
    .flatMap(toAdvisory);
  return new Map(advisories.map(({ id, description }) => [id, description]));
}

/** What makes the check red, one line each. */
export async function findVulnerabilities({ folder, askNpm }: CheckedProject): Promise<string[]> {
  const exceptions = readExceptions(join(folder, EXCEPTIONS_FILE));
  const advisories = advisoriesOf(await askNpm(['audit']));
  const open = [...advisories]
    .filter(([id]) => exceptions[id] === undefined)
    .map(([id, description]) => `audit: ${id} ${description}`);
  const stale = Object.keys(exceptions)
    .filter((id) => !advisories.has(id))
    .map((id) => `audit: ${EXCEPTIONS_FILE} excepts ${id}, which npm audit no longer reports`);
  return [...open, ...stale];
}
