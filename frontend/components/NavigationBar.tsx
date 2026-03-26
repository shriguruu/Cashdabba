"use client";

import { usePathname, useRouter } from "next/navigation";
import { Newspaper, LayoutDashboard, ListChecks, Lightbulb } from "lucide-react";

const tabs = [
  { label: "News", icon: Newspaper, href: "/news" },
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Actions", icon: ListChecks, href: "/actions" },
  { label: "Insights", icon: Lightbulb, href: "/insights" },
];

export default function NavigationBar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-lg safe-area-bottom">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {tabs.map((tab) => {
          const active = pathname.startsWith(tab.href);
          return (
            <button
              key={tab.href}
              onClick={() => router.push(tab.href)}
              className={`flex flex-col items-center gap-0.5 px-4 py-1 transition-colors ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="h-5 w-5" />
              <span className="text-[11px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
