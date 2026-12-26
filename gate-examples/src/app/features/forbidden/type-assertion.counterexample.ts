interface Order {
  readonly id: string;
}

export function toOrder(value: unknown): Order {
  return value as Order;
}
