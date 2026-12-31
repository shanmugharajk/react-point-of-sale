import { useRouter } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

// Shows in place of a page whose data didn't load. "Try again" loads the data again.
export function PageFailed() {
  const router = useRouter();

  return (
    <main className="p-8">
      <p role="alert">Couldn't load this page.</p>
      <Button variant="outline" onClick={() => router.invalidate()} className="mt-4">
        Try again
      </Button>
    </main>
  );
}
