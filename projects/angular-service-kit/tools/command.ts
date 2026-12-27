// The command `angular-service-kit` of the package, run in the root of an app.
import { parseArgs } from 'node:util';
import { findVulnerabilities } from './audit.ts';
import { initialScripts } from './budget.ts';
import { type CheckedProject, CURRENT_PROJECT } from './npm.ts';
import { findOutdated } from './outdated.ts';
import { isThemeCurrent, writeTheme } from './theme.ts';

const USAGE = `usage: angular-service-kit <command>

  theme [--check] [--config theme.config.json] [--theme src/theme.generated.css]
             generate the theme file from the colours of the app; --check only compares and fails on a difference
  audit      known vulnerabilities; exceptions with a reason in audit-exceptions.json
  outdated   direct dependencies behind their newest version; exceptions with a reason in outdated-exceptions.json
             (GATE_CI set: only a warning)
  budget --app dist/<app>/browser --limit <kilobytes>
             the JavaScript a built app loads at its start, compressed; fails over the limit and without any script;
             counts what index.html names, so the build must keep its modulepreload links (preloadInitial)`;

/** Where a command writes to; `console` in the package. */
export interface CommandOutput {
  log(line: string): void;
  error(line: string): void;
}

type Command = (
  args: readonly string[],
  output: CommandOutput,
  project: CheckedProject,
) => Promise<number>;

async function theme(args: readonly string[], output: CommandOutput): Promise<number> {
  const { values } = parseArgs({
    args: [...args],
    options: {
      check: { type: 'boolean', default: false },
      config: { type: 'string', default: 'theme.config.json' },
      theme: { type: 'string', default: 'src/theme.generated.css' },
    },
  });
  if (!values.check) {
    await writeTheme(values);
    output.log(`theme: ${values.theme} written`);
    return 0;
  }
  if (await isThemeCurrent(values)) {
    output.log(`theme: ${values.theme} matches ${values.config}`);
    return 0;
  }
  output.error(`theme: ${values.theme} does not match ${values.config}, generate it again`);
  return 1;
}

async function audit(
  _args: readonly string[],
  output: CommandOutput,
  project: CheckedProject,
): Promise<number> {
  const findings = await findVulnerabilities(project);
  findings.forEach((finding) => {
    output.error(finding);
  });
  return findings.length === 0 ? 0 : 1;
}

async function outdated(
  _args: readonly string[],
  output: CommandOutput,
  project: CheckedProject,
): Promise<number> {
  const findings = await findOutdated(project);
  findings.forEach(({ line }) => {
    output.log(line);
  });
  const onlyWarns = (process.env['GATE_CI'] ?? '') !== '';
  return onlyWarns || findings.every(({ fails }) => !fails) ? 0 : 1;
}

const KILOBYTE = 1000;
const inKilobytes = (bytes: number) => `${(bytes / KILOBYTE).toFixed(1)} KB`;

function budget(args: readonly string[], output: CommandOutput): Promise<number> {
  const { app, limit } = parseArgs({
    args: [...args],
    options: { app: { type: 'string' }, limit: { type: 'string' } },
  }).values;
  if (app === undefined) {
    throw new Error('--app is missing, the folder of the built app');
  }
  const maximum = Number(limit) * KILOBYTE;
  if (!(maximum > 0)) {
    throw new Error('--limit is missing or no number, the most kilobytes the app may load');
  }
  const scripts = initialScripts(app);
  if (scripts.length === 0) {
    throw new Error(`${app}/index.html names no script`);
  }
  for (const { name, bytes } of scripts) {
    output.log(`  ${name}: ${inKilobytes(bytes)}`);
  }
  const total = scripts.reduce((sum, { bytes }) => sum + bytes, 0);
  const summary = `initial JavaScript, compressed: ${inKilobytes(total)} of ${inKilobytes(maximum)}`;
  if (total > maximum) {
    output.error(`budget: over the limit, ${summary}`);
    return Promise.resolve(1);
  }
  output.log(`budget: ${summary}`);
  return Promise.resolve(0);
}

const COMMANDS: ReadonlyMap<string, Command> = new Map([
  ['theme', theme],
  ['audit', audit],
  ['outdated', outdated],
  ['budget', budget],
]);

/** Runs one command and answers with its exit code. */
export async function runCommand(
  args: readonly string[],
  output: CommandOutput,
  project: CheckedProject = CURRENT_PROJECT,
): Promise<number> {
  const [name = '', ...rest] = args;
  const command = COMMANDS.get(name);
  if (command === undefined) {
    output.error(USAGE);
    return 1;
  }
  try {
    return await command(rest, output, project);
  } catch (error) {
    output.error(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}
