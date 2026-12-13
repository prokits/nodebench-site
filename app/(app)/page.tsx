import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import reviews from "@/public/data/reviews.json";
import articles from "@/public/data/articles.json";
import ArticleCard from "./_components/ArticleCard";
import Hero from "./_components/Hero";
import Invite from "./_components/Invite";
import Proof from "./_components/Proof";
import Reveal from "./_components/Reveal";
import ReviewCard from "./_components/ReviewCard";
import Spotlight from "./_components/Spotlight";
import Tools from "./_components/Tools";
import styles from "./_components/home.module.css";

export const metadata: Metadata = {
  title: "Hardware reviews and maker tools",
  description: "Independent hardware reviews, 3D printing tools, and practical articles for makers and engineers.",
};

export default function Home() {
  const latest = reviews.slice(0, 2);
  const posts = articles.filter(article => article.type === "blog").slice(0, 6);

  return (
    <main>
      <Hero latest={reviews[0]} />

      <section className={`${styles.section} ${styles.afterHero}`}>
        <div className="site-width">
          <Reveal className={styles.head}>
            <div>
              <h2>Latest reviews</h2>
              <p>Single-board computers, tested against what they cost in India.</p>
            </div>
            <Link href="/review" className={styles.more}>All reviews <ArrowRight size={16} aria-hidden /></Link>
          </Reveal>
          <Reveal>
            <Spotlight className={`${styles.reviews} ${styles.spot}`}>
              {latest.map(review => <ReviewCard key={review.url} review={review} />)}
            </Spotlight>
          </Reveal>
        </div>
      </section>

      <Proof reviews={reviews} />
      <Tools />

      <section className={styles.section}>
        <div className="site-width">
          <Reveal className={styles.head}>
            <div>
              <h2>Latest articles</h2>
              <p>News and buying guides.</p>
            </div>
            <Link href="/articles" className={styles.more}>All articles <ArrowRight size={16} aria-hidden /></Link>
          </Reveal>
          <Reveal>
            <Spotlight className={`${styles.articles} ${styles.spot}`}>
              {posts.map(article => <ArticleCard key={article.url} article={article} />)}
            </Spotlight>
          </Reveal>
        </div>
      </section>

      <Invite />
    </main>
  );
}
