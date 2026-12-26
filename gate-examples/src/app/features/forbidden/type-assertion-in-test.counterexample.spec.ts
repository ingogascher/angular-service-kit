interface Order {
  readonly id: string;
}

it('reads an order', () => {
  const order = JSON.parse('{"id":"1"}') as Order;
  expect(order.id).toBe('1');
});
