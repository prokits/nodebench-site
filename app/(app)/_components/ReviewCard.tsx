import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import styles from "./home.module.css";

export type Review = {
  title: string;
  url: string;
  date: string;
  description: string;
  thumbnail: string;
  verdict?: string;
  benchmark?: { name: string; value: number; unit: string; note: string };
  productData: Record<string, string | undefined>;
};

export const boardName = (review: Review) => review.title.replace(/ Review$/, "");

/** "₹11,360 (4GB)" is a figure and the thing it is the price of. */
export function splitPrice(price = "") {
  const [, amount, qualifier] = price.match(/^(.*?)(?:\s*\((.*)\))?$/)!;
  return { amount, qualifier };
}

export default function ReviewCard({ review, heading: Heading = "h3" }: { review: Review; heading?: "h2" | "h3" }) {
  const data = review.productData;
  const { amount, qualifier } = splitPrice(data.priceInIndia);
  const facts = [
    ["Processor", data.processor],
    ["Memory", data.ram],
    review.benchmark && [review.benchmark.name, `${review.benchmark.value} tok/s`],
  ].filter((fact): fact is [string, string] => Boolean(fact && fact[1]));

  return (
    <article className={`${styles.card} ${styles.review}`} data-card>
      <div className={styles.shot}>
        <Image src={review.thumbnail} alt="" fill sizes="(max-width: 760px) 100vw, 620px" />
        {amount && (
          <p className={styles.price}>
            <b>{amount}</b>
            <span>{qualifier ? `${qualifier}, in India` : "in India"}</span>
          </p>
        )}
      </div>
      <div className={styles.reviewBody}>
        <Heading>
          <Link href={"/" + review.url} className={styles.cover}>{boardName(review)}</Link>
        </Heading>
        <p>{review.verdict ?? review.description}</p>
        <dl className={styles.facts}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.reviewFoot}>
          <time>{review.date}</time>
          <span className={styles.go}>Read the review <ArrowRight size={16} aria-hidden /></span>
        </p>
      </div>
    </article>
  );
}
