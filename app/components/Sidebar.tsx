"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, type ReactNode } from "react";
import BrandLogo from "./BrandLogo";

// ── Icon components ──────────────────────────────────────────────

function CatalogIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function ProductsIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

function TiersIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

function FeaturesIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function QuotesIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`transition-transform duration-200 ${open ? "rotate-90" : ""}`}
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

// ── Nav data ─────────────────────────────────────────────────────

interface SubItem {
  label: string;
  href: string;
  icon: ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  children?: SubItem[];
}

const navItems: NavItem[] = [
  {
    label: "Catalog",
    href: "/catalog/products",
    icon: <CatalogIcon />,
    children: [
      {
        label: "Products",
        href: "/catalog/products",
        icon: <ProductsIcon />,
      },
      {
        label: "Tiers",
        href: "/catalog/tiers",
        icon: <TiersIcon />,
      },
      {
        label: "Features",
        href: "/catalog/features",
        icon: <FeaturesIcon />,
      },
    ],
  },
  {
    label: "Quotes",
    href: "/quotes",
    icon: <QuotesIcon />,
  },
];

// ── Sidebar ──────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  // Auto-expand any group whose children are active
  const getInitialExpanded = () => {
    const map: Record<string, boolean> = {};
    for (const item of navItems) {
      if (item.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))) {
        map[item.href] = true;
      }
    }
    return map;
  };

  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>(getInitialExpanded);

  useEffect(() => {
    setExpandedItems((prev) => {
      const next = { ...prev };
      for (const item of navItems) {
        if (item.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))) {
          next[item.href] = true;
        }
      }
      return next;
    });
  }, [pathname]);

  function toggleExpand(href: string) {
    setExpandedItems((prev) => ({ ...prev, [href]: !prev[href] }));
  }

  function handleParentClick(item: NavItem) {
    if (item.children && item.children.length > 0) {
      // Always expand and navigate to first child
      setExpandedItems((prev) => ({ ...prev, [item.href]: true }));
      router.push(item.children[0].href);
    } else {
      router.push(item.href);
    }
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[260px] flex-col border-r border-zinc-200 bg-zinc-50/80 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/80">
      {/* Logo / Brand */}
      <div className="flex h-16 items-center border-b border-zinc-200 px-6 dark:border-zinc-800">
        <BrandLogo size="md" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          Manage
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              pathname.startsWith(item.href + "/");
            const hasChildren = item.children && item.children.length > 0;
            const isExpanded = !!expandedItems[item.href];

            return (
              <li key={item.href}>
                {/* Parent item — clicking navigates to first child & expands */}
                <button
                  type="button"
                  onClick={() => handleParentClick(item)}
                  className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 ${isActive
                    ? "bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-500/10 dark:bg-indigo-500/10 dark:text-indigo-400"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200"
                    }`}
                >
                  <span
                    className={`flex-shrink-0 transition-colors duration-150 ${isActive
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
                      }`}
                  >
                    {item.icon}
                  </span>
                  {item.label}

                  {/* Chevron rotates when expanded */}
                  {hasChildren && (
                    <span className="ml-auto text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300">
                      <ChevronIcon open={isExpanded} />
                    </span>
                  )}

                  {!hasChildren && isActive && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                  )}
                </button>

                {/* Children */}
                {hasChildren && (
                  <div
                    className={`overflow-hidden transition-all duration-200 ease-in-out ${isExpanded ? "max-h-60 opacity-100" : "max-h-0 opacity-0"
                      }`}
                  >
                    <ul className="mt-1 space-y-0.5 border-l-2 border-zinc-200 ml-[22px] pl-3 dark:border-zinc-700/60">
                      {item.children!.map((child) => {
                        const isChildActive = pathname === child.href || pathname.startsWith(child.href + "/");
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-all duration-150 ${isChildActive
                                ? "bg-indigo-50/80 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"
                                : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-200"
                                }`}
                            >
                              <span
                                className={`flex-shrink-0 transition-colors duration-150 ${isChildActive
                                  ? "text-indigo-500 dark:text-indigo-400"
                                  : "text-zinc-400 group-hover:text-zinc-500 dark:text-zinc-500 dark:group-hover:text-zinc-400"
                                  }`}
                              >
                                {child.icon}
                              </span>
                              {child.label}
                              {isChildActive && (
                                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-300 text-[11px] font-semibold text-zinc-600 dark:from-zinc-700 dark:to-zinc-600 dark:text-zinc-300">
            A
          </div>
          <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
            Analyst
          </span>
        </div>
      </div>
    </aside>
  );
}
