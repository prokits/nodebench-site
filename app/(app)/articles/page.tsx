import fs from "fs";
import { Metadata } from "next";
import ArticleCard from "../_components/ArticleCard";
import Spotlight from "../_components/Spotlight";
import styles from "../_components/home.module.css";

export const metadata: Metadata = {
  title: "Articles",
  description: "Hardware buying guides, software releases and industry news from nodebench.",
};


const pages = fs
  .readdirSync("app/(app)/articles", { withFileTypes: true })
  .filter((file) => file.isDirectory())
  .map((folder) => folder.name)
  .filter(
    (folder) =>
      !folder.startsWith("(") && !folder.startsWith("_") && folder !== "og"
  );

function getArticlesMetadata() {
  const reviews = pages
    .map((page) => {
      try {
        const { generateMetadata } = require(`./${page}/page.mdx`);
        const { articleInfo } = require(`./${page}/page.mdx`);
        const metadata = generateMetadata();
        return {
          title: metadata.title,
          url: `articles/${page}`,
          ...metadata,
          ...articleInfo,
        };
      } catch (error) {
        console.error(`Error loading metadata for ${page}:`, error);
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  fs.writeFileSync(
    "public/data/articles.json",
    JSON.stringify(reviews, null, 2)
  );

  return reviews;
}

const articles = getArticlesMetadata();

export default function ArticlePage() {
  return (
    <main className="py-10 md:py-16">
      <div className={styles.head}>
        <div>
          <h1>Articles</h1>
          <p>News and buying guides, newest first.</p>
        </div>
      </div>
      <Spotlight className={`${styles.articles} ${styles.spot}`}>
        {articles.filter(article => article.type === "blog").map(article => (
          <ArticleCard key={article.url} article={article} heading="h2" />
        ))}
      </Spotlight>
    </main>
  );
}
