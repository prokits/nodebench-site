import Link from "next/link";
import Reveal from "./Reveal";
import Spotlight from "./Spotlight";
import { boardName, splitPrice, type Review } from "./ReviewCard";
import styles from "./home.module.css";

/** What a review contains, shown with figures taken from the reviews themselves. */
export default function Proof({ reviews }: { reviews: Review[] }) {
  const tested = reviews.filter(review => review.benchmark);
  const fastest = Math.max(...tested.map(review => review.benchmark!.value));
  const quoted = reviews.find(review => review.verdict);
  const power = reviews
    .map(review => ({ name: boardName(review), value: review.productData.power ?? (review.productData.idlePower && `${review.productData.idlePower} at idle`) }))
    .filter(row => row.value);

  return (
    <section className={styles.section}>
      <div className="site-width">
        <Reveal className={styles.head}>
          <div>
            <h2>Real data. Real insights.</h2>
            <p>Every review comes down to numbers you can check, and says where each one came from.</p>
          </div>
        </Reveal>

        <Reveal>
          <Spotlight className={`${styles.bento} ${styles.spot}`}>
            {tested.length > 0 && (
              <article className={`${styles.card} ${styles.cell} ${styles.wide}`} data-card>
                <p className={styles.label}>Benchmarks</p>
                <h3>Results with the source next to every number.</h3>
                <figure className={styles.chart}>
                  <figcaption>{tested[0].benchmark!.name}, {tested[0].benchmark!.unit}</figcaption>
                  {tested.map(review => (
                    <div key={review.url} className={styles.bar}>
                      <strong>{boardName(review)}</strong>
                      <b>{review.benchmark!.value}</b>
                      <div className={styles.track}>
                        <span style={{ "--w": (review.benchmark!.value / fastest) * 100 + "%" } as React.CSSProperties} />
                      </div>
                      <small>{review.benchmark!.note}</small>
                    </div>
                  ))}
                </figure>
              </article>
            )}

            <article className={`${styles.card} ${styles.cell} ${styles.narrow}`} data-card>
              <p className={styles.label}>India pricing</p>
              <h3>What it costs here, in rupees.</h3>
              <dl className={styles.figures}>
                {reviews.filter(review => review.productData.priceInIndia).map(review => {
                  const { amount, qualifier } = splitPrice(review.productData.priceInIndia);
                  return (
                    <div key={review.url}>
                      <dt>{boardName(review)}</dt>
                      <dd>{amount}{qualifier && <span>{qualifier}</span>}</dd>
                    </div>
                  );
                })}
              </dl>
            </article>

            {power.length > 0 && (
              <article className={`${styles.card} ${styles.cell} ${styles.narrow}`} data-card>
                <p className={styles.label}>Power</p>
                <h3>How much it draws, idle and flat out.</h3>
                <dl className={`${styles.figures} ${styles.small}`}>
                  {power.map(row => (
                    <div key={row.name}>
                      <dt>{row.name}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            )}

            {quoted && (
              <article className={`${styles.card} ${styles.cell} ${styles.wide}`} data-card>
                <p className={styles.label}>The short answer</p>
                <h3>Each review opens with which one to buy.</h3>
                <figure className={styles.quote}>
                  <blockquote>{quoted.verdict}</blockquote>
                  <figcaption>
                    From the <Link href={"/" + quoted.url}>{boardName(quoted)} review</Link>
                  </figcaption>
                </figure>
              </article>
            )}
          </Spotlight>
        </Reveal>
      </div>
    </section>
  );
}
