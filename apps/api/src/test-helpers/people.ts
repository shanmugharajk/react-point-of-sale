// The people tests add with addUser.

export const owner = {
  name: "Owner",
  email: "owner@shop.test",
  password: "correct-password",
  role: "admin",
} as const;

export const ravi = {
  name: "Ravi",
  email: "ravi@shop.test",
  password: "ravi-password",
  role: "employee",
} as const;

export const meena = {
  name: "Meena",
  email: "meena@shop.test",
  password: "meena-password",
  role: "employee",
} as const;
