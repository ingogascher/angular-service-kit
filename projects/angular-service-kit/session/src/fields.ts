/** The fields of an object in an answer of the server, whatever they are; none when it is something else. */
export function fieldsOf(content: unknown): Partial<Record<string, unknown>> {
  return typeof content === 'object' && content !== null ? { ...content } : {};
}
