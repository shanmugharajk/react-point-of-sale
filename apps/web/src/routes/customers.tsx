import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/customers")({ component: Customers });

function Customers() {
  return (
    <main>
      <h1>Customers</h1>
      <Link to="/">Home</Link>
    </main>
  );
}
