import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_signed-in/")({ component: Home });

function Home() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Home</h1>
      <Link to="/customers" className="mt-4 inline-block text-indigo-700 hover:underline">
        Customers
      </Link>
    </main>
  );
}
