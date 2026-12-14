"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import Link from "next/link";
import { makerTools, printService } from "@/config/tools";
import reviews from "@/public/data/reviews.json";
import articles from "@/public/data/articles.json";
import styles from "./nav.module.css";

const index = [
  ...reviews, ...makerTools, printService,
  ...articles.filter(article => article.type === "blog"),
  { title: "nodebench Mark", url: "/nodebench_mark", description: "A CLI benchmarking project for single-board computers." },
].map(({ title, url, description }) => ({
  title, description, keywords: url.startsWith("https:") ? "3D printing tools" : "",
  href: url.startsWith("http") || url.startsWith("/") ? url : "/" + url,
}));

export const SEARCH_EVENT = "nodebench:search";

export default function SearchBar() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const results = index.filter(({ title, description, keywords }) =>
    [title, description, keywords].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else dialog.current?.showModal();
      }
    }
    // Other search fields on the page (the homepage hero has one) open this dialog.
    const open = () => dialog.current?.showModal();
    document.addEventListener("keydown", shortcut);
    window.addEventListener(SEARCH_EVENT, open);
    return () => {
      document.removeEventListener("keydown", shortcut);
      window.removeEventListener(SEARCH_EVENT, open);
    };
  }, []);

  return (
    <>
      <button className={styles.search} onClick={() => dialog.current?.showModal()} aria-label="Search" aria-keyshortcuts="Control+k Meta+k">
        <Search size={17} /><span>Search</span><kbd>⌘ K</kbd>
      </button>
      <dialog ref={dialog} aria-label="Search nodebench"
        className="w-[92%] max-w-xl rounded-2xl bg-popover text-foreground shadow-[0_0_0_1px_hsl(var(--foreground)/0.1),0_40px_80px_-20px_rgb(0_0_0/0.8)] backdrop:bg-black/60 backdrop:backdrop-blur-sm mt-[12dvh]"
        onClose={() => setQuery("")}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <form className="flex items-center gap-3 px-4 py-3.5 border-b border-foreground/10" onSubmit={event => {
          event.preventDefault();
          dialog.current?.querySelector("a")?.click();
        }}>
          <Search size={18} className="opacity-60" />
          <input autoFocus value={query} onChange={event => setQuery(event.target.value)}
            aria-label="Search reviews, articles and tools" placeholder="Search reviews, articles and tools"
            className="flex-1 min-w-0 bg-transparent outline-none placeholder:text-foreground/40" />
          <button type="button" aria-label="Close search" className="grid place-items-center size-7 rounded-md text-foreground/60 hover:text-foreground hover:bg-foreground/10" onClick={() => dialog.current?.close()}><X size={17} /></button>
        </form>
        <div className="p-2 max-h-[55dvh] overflow-auto">
          {results.map(item => (
            <Link key={item.href} href={item.href} onClick={() => dialog.current?.close()}
              className="block rounded-lg p-3 hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07] focus-visible:outline-none">
              <span className="flex gap-2 items-center font-medium">{item.title} {item.href.startsWith("http") && <ArrowUpRight size={16} />}</span>
              <span className="mt-1 text-sm opacity-60 line-clamp-2">{item.description}</span>
            </Link>
          ))}
          {!results.length && <p className="p-5 text-center" role="status">No matches. Try “Raspberry Pi” or “3D printing”.</p>}
        </div>
      </dialog>
    </>
  );
}
