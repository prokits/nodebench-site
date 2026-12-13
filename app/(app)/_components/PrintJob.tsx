"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Square } from "lucide-react";
import { demoPrint, makerTools } from "@/config/tools";
import { createVaseRenderer } from "./vase";
import home from "./home.module.css";
import styles from "./tools.module.css";

const LAYERS = Math.round(demoPrint.heightMm / demoPrint.layerHeightMm);
const PRINT_MS = 22_000;
const REST_MS = 3_500;

const [layer1, zplane] = makerTools;

/**
 * One print job seen from both tools: Zplane's layer preview draws the part
 * while Layer1's screen reports the same progress. Runs only while on screen.
 */
export default function PrintJob() {
  const [layer, setLayer] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvas.current || !root.current) return;
    const renderer = createVaseRenderer(canvas.current);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let elapsed = still ? PRINT_MS * 0.62 : 0;
    let frame = 0;
    let last = 0;

    const progress = () => Math.min(1, elapsed / PRINT_MS);
    const paint = (now: number) => {
      renderer.draw(progress(), now, progress() < 1);
      setLayer(Math.round(progress() * LAYERS));
    };

    function tick(now: number) {
      // A background tab can hand back a huge gap. Don't print through it.
      elapsed = (elapsed + Math.min(now - last, 100)) % (PRINT_MS + REST_MS);
      last = now;
      paint(now);
      frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(() => {
      renderer.resize();
      paint(performance.now());
    });
    resize.observe(canvas.current);

    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }, { threshold: 0.2 });
    visible.observe(root.current);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visible.disconnect();
    };
  }, []);

  const done = layer >= LAYERS;
  const percent = Math.round((layer / LAYERS) * 100);
  const minutesLeft = Math.round(demoPrint.minutes * (1 - layer / LAYERS));

  return (
    <div ref={root} className={styles.job}>
      <article className={`${home.card} ${styles.tool} ${home.wide}`} data-card>
        <div className={styles.window}>
          <p className={styles.chrome} aria-hidden>
            <i /><i /><i />
            <span>zplane.nodebench.com</span>
          </p>
          <div className={styles.stage}>
            <canvas ref={canvas} role="img" aria-label="A fluted vase being built up layer by layer in a slicer preview" />
            <p className={styles.readout} aria-hidden>
              <span>Layer {layer} / {LAYERS}</span>
              <span>{(layer * demoPrint.layerHeightMm).toFixed(1)} mm</span>
            </p>
          </div>
        </div>
        <div className={styles.about}>
          <p className={home.label}>Slicer</p>
          <h3><a href={zplane.url} className={home.cover}>{zplane.title}</a></h3>
          <p>Slice a model in your browser and check every layer before you export the G-code.</p>
          <span className={home.go}>Open Zplane <ArrowUpRight size={16} aria-hidden data-out /></span>
        </div>
      </article>

      <article className={`${home.card} ${styles.tool} ${home.narrow}`} data-card>
        <div className={styles.bench}>
          <div className={styles.device} role="img" aria-label={`Layer1 touchscreen showing a print ${percent} percent complete`}>
            <div className={styles.screen} data-done={done} aria-hidden>
              <p className={styles.status}>
                <span>{done ? "Finished" : "Printing"}</span>
                <span>205° / 60°</span>
              </p>
              <p className={styles.percent}>{percent}<small>%</small></p>
              <p className={styles.file}>{demoPrint.file}</p>
              <div className={styles.progress}><span style={{ width: (layer / LAYERS) * 100 + "%" }} /></div>
              <p className={styles.detail}>
                <span>Layer {layer} / {LAYERS}</span>
                <span>{done ? "Done" : `${minutesLeft} min left`}</span>
              </p>
              <p className={styles.keys}>
                <span><Pause /> Pause</span>
                <span><Square /> Stop</span>
              </p>
            </div>
          </div>
        </div>
        <div className={styles.about}>
          <p className={home.label}>Touchscreen</p>
          <h3><a href={layer1.url} className={home.cover}>{layer1.title}</a></h3>
          <p>An open-source touch interface for OctoPrint, made for a Raspberry Pi display.</p>
          <span className={home.go}>Get Layer1 <ArrowUpRight size={16} aria-hidden data-out /></span>
        </div>
      </article>
    </div>
  );
}
