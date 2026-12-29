/** An account of the app, as the server names it. */
export interface Account {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** Somebody with a blocked account cannot sign in. */
  readonly active: boolean;
}

/** A role an account can have, with its texts in the language of the app. */
export interface AccountRole {
  /** As the server names it. */
  readonly value: string;
  readonly text: string;
  /** Gives the role to an account: a point of its menu. */
  readonly assign: string;
}

/** The fields of an object in an answer, whatever they are. */
function fieldsOf(content: unknown): Partial<Record<string, unknown>> {
  return typeof content === 'object' && content !== null ? { ...content } : {};
}

/** The account in an answer of the server; an error when a field is missing or has another type. */
export function parseAccount(content: unknown): Account {
  const { user_id, name, role, active } = fieldsOf(content);
  if (
    typeof user_id !== 'string' ||
    typeof name !== 'string' ||
    typeof role !== 'string' ||
    typeof active !== 'boolean'
  ) {
    throw new TypeError('the answer holds no account');
  }
  return { id: user_id, name, role, active };
}

/** All accounts in an answer of the server. */
export function parseAccounts(content: unknown): readonly Account[] {
  const { users } = fieldsOf(content);
  if (!Array.isArray(users)) {
    throw new TypeError('the answer holds no accounts');
  }
  return users.map(parseAccount);
}
