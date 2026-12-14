import fs from 'fs';
import { Metadata } from "next";
import ReviewCard from "../_components/ReviewCard";
import Spotlight from "../_components/Spotlight";
import styles from "../_components/home.module.css";

export const metadata: Metadata = {
    title: "Hardware Reviews",
    description: "Single-board computers compared on performance, power, expandability and price in India.",
};

const pages = fs
    .readdirSync("app/(app)/review", { withFileTypes: true })
    .filter((file) => file.isDirectory())
    .map((folder) => folder.name)
    .filter(
        (folder) =>
            !folder.startsWith("(") && !folder.startsWith("_") && folder !== "og",
    );

function getReviewsMetadata() {
    const reviews = pages.map((page) => {
        try {
            const { metadata } = require(`./${page}/page.mdx`);
            const { reviewInfo } = require(`./${page}/page.mdx`);

            return {
                title: metadata.title,
                url: `review/${page}`,
                ...metadata,
                ...reviewInfo
            };
        } catch (error) {
            console.error(`Error loading metadata for ${page}:`, error);
            return null;
        }
    }).filter(Boolean).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    fs.writeFileSync('public/data/reviews.json', JSON.stringify(reviews, null, 2));
    
    return reviews;
}

const reviews = getReviewsMetadata();

export default function ReviewPage() {
  return (
    <main className="py-10 md:py-16">
      <div className={styles.head}>
        <div>
          <h1>Reviews</h1>
          <p>Single-board computers, with benchmarks, power figures and what each one costs in India.</p>
        </div>
      </div>
      <Spotlight className={`${styles.reviews} ${styles.spot}`}>
        {reviews.map(review => <ReviewCard key={review.url} review={review} heading="h2" />)}
      </Spotlight>
    </main>
  );
}
