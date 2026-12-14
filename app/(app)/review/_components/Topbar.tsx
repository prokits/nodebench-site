import Image from "next/image"
import { cn } from "@/lib/utils"
import styles from "./review.module.css"

export default function Topbar({
    brandName,
    brandLogo,
    invertLogoInDark = false,
    title,
    author,
    date
}: {
    brandName: string,
    brandLogo: string,
    invertLogoInDark?: boolean,
    title: string,
    author: string,
    date: string
}) {
    return (
        <div className="mb-10 pt-10 md:pt-14">
            <div className="flex items-center gap-2 pb-4">
                {brandLogo && <Image 
                src={brandLogo} 
                alt={brandName} 
                width="100" 
                height="10"
                className={cn(
                    "object-contain object-left max-h-6 w-min",
                    invertLogoInDark && "dark:brightness-0 dark:invert"
                )}
                 />}
                {!brandLogo && brandName && <span>{brandName}</span>}

            </div>
            <h1 className={cn("display", styles.title)}>{title}</h1>
            <p className={styles.byline}>By {author} on {date}</p>
        </div>
    )
}
