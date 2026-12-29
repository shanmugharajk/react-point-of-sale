import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_signed-in/customers")({ component: Customers });

function Customers() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
      <Link to="/" className="mt-4 inline-block text-indigo-700 hover:underline">
        Home
      </Link>
    </main>
  );
}
