// The names only a harness knows, written as placeholders in loop-kit's shared texts and filled in when the plugin is
// copied for that harness (scripts/release/distribution.mjs). Each adapter holds its own names.json; a text names no
// harness, and the agent still reads the exact name. Pure: no files, no network.
//
// A placeholder is two braces around one of these, with no space after the opening braces:
//   {{plugin-root}}            the folder the plugin is installed in, as the harness spells it in a command
//   {{adapter}}                the adapter's folder, from the plugin root: loop-kit/adapters/<harness>
//   {{ask-tool}}               the tool that asks the person a question with options
//   {{tool-loader}}            how the agent loads a tool before its first call
//   {{tool <server> <tool>}}   an MCP tool, by its server and its own name
//   {{tool-prefix <server>}}   what the harness puts before a server's tool names
// A `{{ }}` or `{{ … }}` in a text about apps (an expression in a page) is not a placeholder and is left alone.

export const PLACEHOLDER = /\{\{([a-z][a-z-]*(?: [a-z][a-z0-9_-]*)*)\}\}/gu;

const PLAIN = ['plugin-root', 'adapter', 'ask-tool', 'tool-loader'];

/** Every placeholder in a text, in order, as written between the braces. */
export function placeholdersIn(text) {
  return [...text.matchAll(PLACEHOLDER)].map((match) => match[1]);
}

/** The harness's text for one placeholder, or an error that names what is missing. */
export function nameFor(placeholder, names) {
  const [key, ...rest] = placeholder.split(' ');
  if (PLAIN.includes(key) && rest.length === 0) {
    if (typeof names[key] !== 'string') throw new Error(`names.json has no "${key}"`);
    return names[key];
  }
  if ((key === 'tool' && rest.length === 2) || (key === 'tool-prefix' && rest.length === 1)) {
    const prefix = names['tool-prefix']?.[rest[0]];
    if (typeof prefix !== 'string') throw new Error(`names.json has no tool-prefix for the "${rest[0]}" server`);
    return key === 'tool' ? `${prefix}${rest[1]}` : prefix;
  }
  throw new Error(`{{${placeholder}}} is not a placeholder: use one of ${PLAIN.map((name) => `{{${name}}}`).join(', ')}, {{tool <server> <tool>}} or {{tool-prefix <server>}}`);
}

/** The text with every placeholder filled from one harness's names. Throws on a placeholder it cannot fill. */
export function fillNames(text, names, file = 'a text') {
  return text.replace(PLACEHOLDER, (_whole, placeholder) => {
    try {
      return nameFor(placeholder, names);
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
  });
}
