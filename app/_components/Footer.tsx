import Link from "next/link";
import { makerTools } from "@/config/tools";
import Brand from "./Brand";
import styles from "./footer.module.css";

const sections = [
  { name: "Read", links: [["Reviews", "/review"], ["Articles", "/articles"], ["RSS feed", "/rss.xml"]] },
  { name: "Make", links: [...makerTools.map(tool => [tool.title, tool.url]), ["3D printing", "/3d-printing"], ["nodebench Mark", "/nodebench_mark"]] },
  { name: "nodebench", links: [["About", "/about"], ["Contact", "/contact"], ["Ethics statement", "/ethics-statement"], ["Privacy policy", "/privacy-policy"]] },
  { name: "Follow", links: [["X", "https://twitter.com/nodebench"], ["Mastodon", "https://mastodon.social/@nodebench"], ["Reddit", "https://reddit.com/r/nodebench"]] },
];

export default function Footer() {
  return (
    <footer className={`ink ${styles.footer}`}>
      <div className="site-width">
        <div className={styles.links}>
          <div className={styles.about}>
            <Brand />
            <p>Hardware reviews and 3D printing tools for makers.</p>
          </div>
          {sections.map(section => (
            <nav key={section.name} aria-label={section.name}>
              <h3>{section.name}</h3>
              {section.links.map(([label, href]) => (
                <Link key={href} href={href}>{label}</Link>
              ))}
            </nav>
          ))}
        </div>
        <div className={styles.legal}>
          <p>© {new Date().getFullYear()} nodebench</p>
          <p>Purchases through affiliate links may earn <a href="https://prokits.digital">Prokits Digital</a> a commission.</p>
        </div>
      </div>
    </footer>
  );
}
