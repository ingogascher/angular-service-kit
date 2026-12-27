/** The person who is signed in, as the server names them. */
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** The password was given by somebody else and has to be changed before anything else is possible. */
  readonly mustChangePassword: boolean;
}
