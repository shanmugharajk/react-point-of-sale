import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Lock } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export function AdminOnly() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Lock />
          </EmptyMedia>
          <EmptyTitle>Only the admin can open this</EmptyTitle>
          <EmptyDescription>Ask the owner if you need something changed.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link to="/" className={cn(buttonVariants({ variant: "outline" }))}>
            Go home
          </Link>
        </EmptyContent>
      </Empty>
    </main>
  );
}
