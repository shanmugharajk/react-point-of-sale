import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

// Switches between light and dark. index.html reads the saved choice on the next visit.
function switchTheme() {
  const isDark = document.documentElement.classList.toggle("dark");

  localStorage.setItem("theme", isDark ? "dark" : "light");
}

export function ThemeToggle() {
  return (
    <Button variant="ghost" size="icon-sm" aria-label="Switch theme" onClick={switchTheme}>
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}
