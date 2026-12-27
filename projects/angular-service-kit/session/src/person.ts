/** The person who is signed in, as the server names them. */
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** The password was given by somebody else and has to be changed before anything else is possible. */
  readonly mustChangePassword: boolean;
}

/** The person in an answer of the server; nothing when a field is missing or has another type. */
export function parsePerson(content: unknown): Person | undefined {
  if (typeof content !== 'object' || content === null) {
    return undefined;
  }
  const { user_id, name, role, must_change_password }: Partial<Record<string, unknown>> = {
    ...content,
  };
  if (
    typeof user_id !== 'string' ||
    typeof name !== 'string' ||
    typeof role !== 'string' ||
    typeof must_change_password !== 'boolean'
  ) {
    return undefined;
  }
  return { id: user_id, name, role, mustChangePassword: must_change_password };
}

const FIELDS = ['id', 'name', 'role', 'mustChangePassword'] as const;

/** Whether nothing about the person has changed. */
export function isSamePerson(one: Person | undefined, other: Person | undefined): boolean {
  return FIELDS.every((field) => one?.[field] === other?.[field]);
}
