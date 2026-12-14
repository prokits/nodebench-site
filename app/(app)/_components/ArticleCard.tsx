import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import styles from "./home.module.css";

export type Article = { title: string; url: string; date: string; description: string; thumbnail: string };

export default function ArticleCard({ article, heading: Heading = "h3" }: { article: Article; heading?: "h2" | "h3" }) {
  return (
    <article className={`${styles.card} ${styles.article}`} data-card>
      <div className={styles.thumb}>
        <Image src={article.thumbnail} alt="" fill sizes="(max-width: 760px) 100vw, 600px" />
      </div>
      <time dateTime={article.date}>{format(new Date(article.date), "d MMM yyyy")}</time>
      <Heading>
        <Link href={"/" + article.url} className={styles.cover}>{article.title}</Link>
      </Heading>
      <p>{article.description}</p>
    </article>
  );
}
