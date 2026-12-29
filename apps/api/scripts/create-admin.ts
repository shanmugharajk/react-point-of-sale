import { newUserSchema } from "@point-of-sale/schemas/users";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

import { openDatabase } from "#db/database.ts";
import { addUser } from "#users/add-user.ts";

// Hides the password while it is typed.
let hideTyping = false;
const screen = new Writable({
  write(text, _encoding, done) {
    if (!hideTyping) process.stdout.write(text);
    done();
  },
});

const terminal = createInterface({ input: process.stdin, output: screen, terminal: true });

async function askPassword(label: string) {
  process.stdout.write(label);
  hideTyping = true;
  const password = await terminal.question("");
  hideTyping = false;
  process.stdout.write("\n");

  return password;
}

try {
  const name = await terminal.question("Name: ");
  const email = await terminal.question("Email: ");
  const password = await askPassword("Password: ");
  const repeatedPassword = await askPassword("Repeat password: ");

  if (password !== repeatedPassword) {
    throw new Error("Passwords do not match.");
  }

  const newAdmin = newUserSchema.safeParse({ name, email, password });

  if (!newAdmin.success) {
    throw new Error(newAdmin.error.issues[0]?.message);
  }

  await addUser(openDatabase(), { ...newAdmin.data, role: "admin" }, null);
  console.log(`Admin ${newAdmin.data.email} created.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  terminal.close();
}
