// The boundaries of an app and of a component library: slices do not know each other, a stage of Atomic Design knows
// only the stages below it.
import type { IConfiguration, IForbiddenRuleType } from 'dependency-cruiser';

const STAGES = ['theme', 'atoms', 'molecules', 'organisms', 'templates', 'pages'];
const FOREIGN_CODE = 'node_modules';

/** One rule per stage: it must not reach any stage above it. */
const stageRules = STAGES.slice(0, -1).map((stage, index): IForbiddenRuleType => {
  const higherStages = STAGES.slice(index + 1).join('|');
  return {
    name: `atomic-design-${stage}`,
    comment: 'A stage of Atomic Design imports only from the stages below it.',
    severity: 'error',
    from: { path: `(^|/)${stage}/`, pathNot: FOREIGN_CODE },
    to: { path: `(^|/)(${higherStages})/`, pathNot: FOREIGN_CODE },
  };
});

const config: IConfiguration = {
  forbidden: [
    {
      name: 'slices-are-independent',
      comment: 'A slice never imports another one; what both need moves to shared/ or into a kit.',
      severity: 'error',
      from: { path: '(^|/)features/([^/]+)/' },
      to: { path: '(^|/)features/[^/]+/', pathNot: '(^|/)features/$2/' },
    },
    {
      name: 'shared-knows-no-slice',
      comment: 'What slices share must not depend on one of them.',
      severity: 'error',
      from: { path: '(^|/)shared/', pathNot: '(^|/)features/' },
      to: { path: '(^|/)features/' },
    },
    ...stageRules,
    {
      name: 'no-circular',
      comment: 'Dependencies have one direction.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      comment: 'An import that is not found is not checked either.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: FOREIGN_CODE },
    exclude: { path: '(^|/)dist/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    // Packages of Angular name their files only in `exports`; types count as well.
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'default'],
    },
  },
};

export default config;
