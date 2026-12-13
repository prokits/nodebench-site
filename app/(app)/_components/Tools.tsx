import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { demoPrint } from "@/config/tools";
import { estimatePrint, formatPrice } from "@/lib/printing/estimate";
import PrintJob from "./PrintJob";
import Reveal from "./Reveal";
import Spotlight from "./Spotlight";
import home from "./home.module.css";
import styles from "./tools.module.css";

export default function Tools() {
  // The vase the slicer card prints, priced the way /3d-printing would price it.
  const estimate = estimatePrint(
    { source: "sliced", grams: demoPrint.grams, minutes: demoPrint.minutes },
    { material: "pla", quality: "standard", infill: 15, supports: false, quantity: 1 },
  );

  return (
    <section id="tools" className={home.section}>
      <div className="site-width">
        <Reveal className={home.head}>
          <div>
            <h2>Tools we build.</h2>
            <p>Software for the printer on your desk, and a print service if you don&apos;t have one.</p>
          </div>
        </Reveal>

        <Reveal>
          <Spotlight className={`${styles.grid} ${home.spot}`}>
            <PrintJob />

            <article className={`${home.card} ${styles.tool} ${home.half}`} data-card>
              <div className={styles.photo}>
                <Image src="/images/printing/parts.webp" alt="Three 3D printed vases in white, coral and black" fill sizes="(max-width: 980px) 100vw, 620px" />
                <p className={styles.quote}>
                  <span>This vase in PLA, {demoPrint.grams} g</span>
                  <b>{formatPrice(estimate.total)}</b>
                </p>
              </div>
              <div className={styles.about}>
                <p className={home.label}>Print service</p>
                <h3><Link href="/3d-printing" className={home.cover}>No printer? Send us a model.</Link></h3>
                <p>Upload an STL, choose a material and see the price before you ask for a quote.</p>
                <span className={home.go}>Price your part <ArrowRight size={16} aria-hidden /></span>
              </div>
            </article>

            <article className={`${home.card} ${styles.tool} ${home.half}`} data-card>
              <div className={styles.dial} aria-hidden>
                <svg viewBox="0 0 320 190" fill="none">
                  <defs>
                    <linearGradient id="sweep" x1="40" y1="0" x2="280" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#7a2416" />
                      <stop offset="0.6" stopColor="#F35541" />
                      <stop offset="1" stopColor="#ffb3a3" />
                    </linearGradient>
                  </defs>
                  <path d="M40 170a120 120 0 0 1 240 0" stroke="currentColor" strokeOpacity="0.1" strokeWidth="14" strokeLinecap="round" />
                  <path className={styles.sweep} d="M40 170a120 120 0 0 1 240 0" stroke="url(#sweep)" strokeWidth="14" strokeLinecap="round" pathLength="100" />
                  {Array.from({ length: 21 }, (_, tick) => {
                    const angle = Math.PI * (1 - tick / 20);
                    const inner = tick % 5 ? 96 : 88;
                    return (
                      <line key={tick} x1={160 + Math.cos(angle) * inner} y1={170 - Math.sin(angle) * inner}
                        x2={160 + Math.cos(angle) * 102} y2={170 - Math.sin(angle) * 102}
                        stroke="currentColor" strokeOpacity={tick % 5 ? 0.18 : 0.4} strokeWidth="1.5" strokeLinecap="round" />
                    );
                  })}
                  <g className={styles.needle}>
                    <line x1="160" y1="170" x2="160" y2="78" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </g>
                  <circle cx="160" cy="170" r="9" fill="currentColor" />
                  <circle cx="160" cy="170" r="3.5" fill="#F35541" />
                </svg>
              </div>
              <div className={styles.about}>
                <p className={home.label}>In development</p>
                <h3><Link href="/nodebench_mark" className={home.cover}>nodebench Mark</Link></h3>
                <p>A benchmark CLI for single-board computers and other small hardware, written from scratch in Rust.</p>
                <span className={home.go}>Learn more <ArrowRight size={16} aria-hidden /></span>
              </div>
            </article>
          </Spotlight>
        </Reveal>
      </div>
    </section>
  );
}
