import Link from "next/link";
import Reveal from "./Reveal";
import styles from "./home.module.css";

export default function Invite() {
  return (
    <section className={styles.section}>
      <Reveal className="site-width">
        <div className={`${styles.card} ${styles.invite}`}>
          <h2>Want to showcase your hardware?</h2>
          <p>
            If you make single-board computers, IoT devices or embedded systems, we&apos;d like to hear from you.
          </p>
          <div>
            <Link href="/contact" className="button">Contact us</Link>
            <Link href="/ethics-statement" className="button button-quiet">How we review</Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
