import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Point of Sale</h1>
      <Link to="/customers" className="mt-4 inline-block text-indigo-700 hover:underline">
        Customers
      </Link>
    </main>
  );
}
