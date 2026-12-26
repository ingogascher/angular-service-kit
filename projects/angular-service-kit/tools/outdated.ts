// Direct dependencies locked behind their newest stable version. A version counts once it has been published for
// MIN_RELEASE_AGE_DAYS: a fresh, possibly compromised release never forces an update. Never beyond the dist-tag
// `latest`. A later major that has to wait is an exception in outdated-exceptions.json (package -> reason); the newest
// version within the locked major still counts, a withdrawn one never does. A package the registry does not answer for is reported, never skipped.
import { join } from 'node:path';
import {
  isJsonObject,
  readExceptions,
  readJsonObject,
  stringEntries,
  type JsonObject,
} from './json.ts';
import type { CheckedProject } from './npm.ts';

const EXCEPTIONS_FILE = 'outdated-exceptions.json';
const MIN_RELEASE_AGE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const STABLE = /^\d+\.\d+\.\d+$/;
/** A dependency from an address, a repository or a folder is not looked up in the registry. */
const NOT_FROM_REGISTRY = /^(?!npm:)(?:[a-z+]+:|\.|\/)/i;
/** A package from the registry installed under another name: `npm:<package>@<version>`. */
const ALIAS = /^npm:(@?[^@]+)/;

export interface OutdatedFinding {
  readonly line: string;
  readonly fails: boolean;
}

/** The numbers of a version, without what follows them in a preview (`-rc.1`). */
function parts(version: string): number[] {
  return version
    .replace(/[-+].*$/, '')
    .split('.')
    .map(Number);
}

function isPreview(version: string): boolean {
  return version.includes('-');
}

function majorOf(version: string): number {
  return parts(version)[0] ?? 0;
}

/** A preview comes before the release with the same numbers. */
function compareVersions(left: string, right: string): number {
  const other = parts(right);
  const differences = parts(left).map((part, index) => part - (other[index] ?? 0));
  const previews = Number(isPreview(right)) - Number(isPreview(left));
  return [...differences, previews].find((difference) => difference !== 0) ?? 0;
}

function newestOf(versions: readonly string[]): string | undefined {
  return versions.toSorted(compareVersions).at(-1);
}

/** Every stable version up to `latest` that has been published long enough; without a network npm prints only its error. */
function dueVersions(document: JsonObject): string[] {
  const publishedBy = Date.now() - MIN_RELEASE_AGE_DAYS * DAY_MS;
  const latest = stringEntries(document['dist-tags'])['latest'];
  const available = [document['versions']].flat();
  if (latest === undefined || document['time'] === undefined || available[0] === undefined) {
    throw new Error(`npm: ${JSON.stringify(document['error'] ?? 'no versions')}`);
  }
  return Object.entries(stringEntries(document['time']))
    .filter(([version]) => STABLE.test(version) && available.includes(version))
    .filter(([version]) => compareVersions(version, latest) <= 0)
    .filter(([, published]) => Date.parse(published) <= publishedBy)
    .map(([version]) => version);
}

function behind(
  name: string,
  locked: string,
  due: readonly string[],
  exception: string | undefined,
): OutdatedFinding[] {
  const newer = due.filter((version) => compareVersions(version, locked) > 0);
  const laterMajor = newer.filter((version) => majorOf(version) > majorOf(locked));
  const excepted = exception === undefined ? undefined : newestOf(laterMajor);
  const required = newestOf(
    excepted === undefined ? newer : newer.filter((version) => !laterMajor.includes(version)),
  );
  return [
    ...(excepted === undefined
      ? []
      : [
          {
            line: `outdated: ${name} ${locked} -> ${excepted} (exception: ${exception ?? ''})`,
            fails: false,
          },
        ]),
    ...(required === undefined
      ? []
      : [{ line: `outdated: ${name} ${locked} -> ${required}`, fails: true }]),
  ];
}

/** The direct dependencies of this package and its workspaces that come from the registry: name here -> name there. */
function directDependencies(folder: string): Map<string, string> {
  const root = readJsonObject(join(folder, 'package.json'));
  const workspaces = Array.isArray(root['workspaces']) ? root['workspaces'].map(String) : [];
  const manifests = [
    root,
    ...workspaces.map((workspace) => readJsonObject(join(folder, workspace, 'package.json'))),
  ];
  const specifications = manifests.flatMap((manifest) =>
    [manifest['dependencies'], manifest['devDependencies']].flatMap((dependencies) =>
      Object.entries(stringEntries(dependencies)),
    ),
  );
  return new Map(
    specifications
      .filter(([, version]) => !NOT_FROM_REGISTRY.test(version))
      .map(([name, version]) => [name, ALIAS.exec(version)?.[1] ?? name]),
  );
}

/** The version in the lock file; one that is missing there counts as 0.0.0, so any published version is due. */
function lockedVersions(folder: string): (name: string) => string {
  const packages = readJsonObject(join(folder, 'package-lock.json'))['packages'];
  return (name) => {
    const entry = isJsonObject(packages) ? packages[`node_modules/${name}`] : undefined;
    return stringEntries(entry)['version'] ?? '0.0.0';
  };
}

export async function findOutdated({ folder, askNpm }: CheckedProject): Promise<OutdatedFinding[]> {
  const exceptions = readExceptions(join(folder, EXCEPTIONS_FILE));
  const lockedVersion = lockedVersions(folder);
  const findings = [...directDependencies(folder)].map(async ([name, published]) => {
    try {
      const document = await askNpm(['view', published, 'dist-tags', 'time', 'versions']);
      return behind(name, lockedVersion(name), dueVersions(document), exceptions[name]);
    } catch (error) {
      return [{ line: `outdated: no answer for ${name}: ${String(error)}`, fails: true }];
    }
  });
  return (await Promise.all(findings)).flat();
}
