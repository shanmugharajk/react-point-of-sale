// The people tests add with addUser.

export const owner = {
  name: "Owner",
  email: "owner@shop.test",
  password: "correct-password",
  role: "admin",
} as const;

export const bob = {
  name: "Bob",
  email: "bob@shop.test",
  password: "bob-password",
  role: "employee",
} as const;

export const alice = {
  name: "Alice",
  email: "alice@shop.test",
  password: "alice-password",
  role: "employee",
} as const;
