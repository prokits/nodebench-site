import Image from "next/image";
import { format } from "date-fns";
import styles from "../../review/_components/review.module.css";

export default function Topbar({
  thumbnail,
  thumbnailCaption,
  title,
  author,
  date,
}: {
  thumbnail: string;
  thumbnailCaption?: string;
  title: string;
  author: string;
  date: string;
}) {
  return (
    <div className="mb-10 mt-10 md:mt-14">
      <h1 className={`display ${styles.title}`}>{title}</h1>
      <p className={styles.byline}>By {author} on {format(new Date(date), "d MMM yyyy")}</p>

      <Image
        src={thumbnail}
        alt={title}
        width={1200}
        height={400}
        className="mb-6 mt-8 w-full h-auto rounded-2xl"
      />
      {thumbnailCaption && (
        <p
          className="
                text-xs text-gray-500 dark:text-muted-foreground mt-1
                flex items-center gap-1 
            "
        >
          {thumbnailCaption}
        </p>
      )}
    </div>
  );
}
