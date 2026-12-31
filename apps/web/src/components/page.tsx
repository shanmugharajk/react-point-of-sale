import type { PropsWithChildren, ReactNode } from "react";

type PageProps = PropsWithChildren<{ title: string; description: string; action?: ReactNode }>;

// A page's width and spacing, with its heading at the top. The action sits beside the heading.
export function Page({ title, description, action, children }: PageProps) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>

      {children}
    </main>
  );
}
