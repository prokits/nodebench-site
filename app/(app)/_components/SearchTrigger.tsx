"use client";

import { Search } from "lucide-react";
import { SEARCH_EVENT } from "@/app/_components/SearchBar";
import styles from "./hero.module.css";

/** Looks like a search field; opens the site search dialog. */
export default function SearchTrigger() {
  return (
    <button type="button" className={styles.search} onClick={() => window.dispatchEvent(new Event(SEARCH_EVENT))}>
      <Search size={17} aria-hidden />
      <span>Search reviews, articles and tools</span>
      <kbd aria-hidden>⌘K</kbd>
    </button>
  );
}
