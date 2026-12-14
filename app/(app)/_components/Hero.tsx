import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SearchTrigger from "./SearchTrigger";
import styles from "./hero.module.css";

export default function Hero({ latest }: { latest: { title: string; url: string } }) {
  return (
    <section className={`ink ${styles.hero}`}>
      <div className={styles.backdrop} aria-hidden>
        <video autoPlay muted loop playsInline preload="metadata" poster="/images/home/hero-poster.webp">
          <source src="/hero.mp4" type="video/mp4" />
        </video>
      </div>

      <div className={`site-width ${styles.content}`}>
        <Link href={"/" + latest.url} className={styles.pill}>
          <span>Latest review</span>
          {latest.title.replace(/ Review$/, "")}
          <ArrowRight size={14} aria-hidden />
        </Link>
        <h1>Real performance.<br />Real results.</h1>
        <p>
          Single-board computers reviewed with benchmarks, power figures and prices in India.
          Plus the 3D printing tools we build.
        </p>
        <div className={styles.actions}>
          <Link href="/review" className="button">Read the reviews</Link>
          <SearchTrigger />
        </div>
      </div>
    </section>
  );
}
