// Rules of the kit for what no rule set covers.
import angular from 'angular-eslint';
import { Linter, type Rule } from 'eslint';

const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const STYLE_ELEMENT = /<style[\s>]/gi;
/** Keeps the positions of what follows. */
const blank = (text: string) => ' '.repeat(text.length);

/** The parser of the templates takes `<style>` out before any rule sees it, so this rule reads the source. */
export const noStyleElement: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      styleElement: 'Styles belong into the style file of the component, not into the template.',
    },
  },
  create: (context) => ({
    Program() {
      const { sourceCode } = context;
      const template = sourceCode.getText().replace(HTML_COMMENT, blank);
      for (const { index } of template.matchAll(STYLE_ELEMENT)) {
        context.report({ loc: sourceCode.getLocFromIndex(index), messageId: 'styleElement' });
      }
    },
  }),
};

/** Options of `no-inline-styles`: a style is bound only when its value is calculated at runtime. */
export const ONLY_COMPUTED_STYLES = { allowBindToStyle: 'dynamic', allowNgStyle: false };

const HOST_BINDING =
  "Decorator[expression.callee.name=/^(Component|Directive)$/] Property[key.name='host'] > ObjectExpression > Property";
const STYLE_BINDING = /^\[(?:attr\.)?style[.\]]/;

type HostProperty = Extract<Rule.Node, { type: 'Property' }>;

/** The text of a string in quotes or backticks; nothing for a value whose text is not in this place. */
function staticText(node: HostProperty['key'] | HostProperty['value']): string | undefined {
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis.map(({ value }) => value.cooked).join('');
  }
  return node.type === 'Literal' ? String(node.value) : undefined;
}

/** Whether a template with this binding on an element would be red; the host of a component gets the same answer. */
function isFixedInTemplate(binding: string, expression: string): boolean {
  const element = `<p ${binding}="${expression.replaceAll('"', '&quot;')}"></p>`;
  const messages = new Linter().verify(
    element,
    {
      files: ['**/*.html'],
      languageOptions: { parser: angular.templateParser },
      plugins: { '@angular-eslint/template': angular.templatePlugin },
      rules: { '@angular-eslint/template/no-inline-styles': ['error', ONLY_COMPUTED_STYLES] },
    },
    'host.html',
  );
  return messages.length > 0;
}

/** `no-inline-styles` for the `host` of a component or directive, which is no template. */
export const noFixedHostStyle: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      fixedStyle:
        'A fixed style belongs into the style file of the component; only a computed value is bound.',
    },
  },
  create: (context) => ({
    [HOST_BINDING](node: HostProperty) {
      const binding = staticText(node.key);
      const expression = staticText(node.value);
      if (binding === undefined || expression === undefined) {
        return; // a constant or something put together: whether it is fixed cannot be read here
      }
      if (STYLE_BINDING.test(binding) && isFixedInTemplate(binding, expression)) {
        context.report({ node, messageId: 'fixedStyle' });
      }
    },
  }),
};
