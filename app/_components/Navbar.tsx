"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { makerTools } from "@/config/tools";
import ThemeToggle from "@/components/ThemeToggle";
import Brand from "./Brand";
import SearchBar from "./SearchBar";
import styles from "./nav.module.css";

const links = [
  ["/review", "Reviews"],
  ["/articles", "Articles"],
  ["/3d-printing", "3D printing"],
];

export default function Navbar() {
  const pathname = usePathname();
  const [menu, setMenu] = useState<"mobile" | "tools" | null>(null);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const tools = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menu) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        (menu === "mobile" ? toggle : tools).current?.focus();
        setMenu(null);
      }
    }
    function outside(event: Event) {
      if (!nav.current?.contains(event.target as Node)) setMenu(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [menu]);

  return (
    <header className={`ink ${styles.header}`} onClick={event => {
      if ((event.target as HTMLElement).closest("a")) setMenu(null);
    }}>
      <div className={`site-width ${styles.row}`}>
        <Brand />
        <nav ref={nav} aria-label="Main" className={styles.navigation}>
          <button className={styles.toggle} ref={toggle} aria-expanded={menu === "mobile"}
            aria-label={menu === "mobile" ? "Close menu" : "Open menu"}
            onClick={() => setMenu(menu === "mobile" ? null : "mobile")}>
            {menu === "mobile" ? <X /> : <Menu />}
          </button>
          <div className={styles.links} data-open={menu === "mobile"}>
            {links.map(([url, label]) => (
              <Link key={url} href={url} aria-current={pathname === url ? "page" : pathname.startsWith(url + "/") ? "location" : undefined}>
                {label}
              </Link>
            ))}
            <div className={styles.tools}>
              <button ref={tools} onClick={() => setMenu(menu === "tools" ? null : "tools")}
                aria-expanded={menu === "tools"}>Tools <ChevronDown size={15} /></button>
              <div className={styles.dropdown} data-open={menu === "tools"}>
                {makerTools.map(tool => (
                  <a key={tool.url} href={tool.url}>
                    <strong>{tool.title} <ArrowUpRight size={15} /></strong>
                    <span>{tool.description}</span>
                  </a>
                ))}
                <Link href="/nodebench_mark">nodebench Mark</Link>
              </div>
            </div>
          </div>
        </nav>
        <div className={styles.actions}>
          <SearchBar />
          <ThemeToggle className="size-9" />
        </div>
      </div>
    </header>
  );
}
