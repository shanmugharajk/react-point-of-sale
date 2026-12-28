import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main>
      <h1>Point of Sale</h1>
      <Link to="/customers">Customers</Link>
    </main>
  );
}
