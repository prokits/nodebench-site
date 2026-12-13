import { StaticImport } from "next/dist/shared/lib/get-img-props";
import Image from "next/image";
import styles from "./review.module.css";

type AtAGlanceData = {
    launchDate: string;
    launchPrice: string;
    priceInIndia?: string;
    processor?: string;
    gpu?: string;
    ram?: string;
    power?: string;
    idlePower?: string;
    inProduction?: string;
}

type ImageData = {
    src: string | StaticImport;
    description?: string;
    alt: string;
}

// The facts every review states, in the order the page lists them.
const specs: { label: string; value: (data: AtAGlanceData) => string | undefined }[] = [
    { label: "Price in India", value: data => data.priceInIndia },
    { label: "Launched", value: data => `${data.launchDate} at ${data.launchPrice}` },
    { label: "Processor", value: data => data.processor },
    { label: "Graphics", value: data => data.gpu },
    { label: "Memory", value: data => data.ram },
    { label: "Power", value: data => data.power ?? (data.idlePower && `${data.idlePower} at idle`) },
    { label: "In production", value: data => data.inProduction },
];

type GlanceProps = {
    productData: AtAGlanceData,
    description: string,
    images: ImageData[],
}

export default function Glance({
    productData,
    description,
    images,
}: GlanceProps
) {
    const [price, ...rest] = specs
        .map(spec => ({ label: spec.label, value: spec.value(productData) }))
        .filter(spec => spec.value);
    // "₹11,360 (4GB)" reads as a figure and the thing it is the price of.
    const [, amount, qualifier] = price.value!.match(/^(.*?)(?:\s*\((.*)\))?$/)!;

    return (
        <div className={styles.glance}>
            <div className={styles.photo}>
                <Image
                    src={images[0].src}
                    alt={images[0].alt}
                    sizes="(max-width: 860px) 100vw, 640px"
                    priority
                />
            </div>

            <div className={styles.answer}>
                <span>Our verdict</span>
                <p className={styles.verdict}>{description}</p>
                <dl className={styles.facts}>
                    <div className={styles.price}>
                        <dt>{price.label}</dt>
                        <dd><b>{amount}</b>{qualifier}</dd>
                    </div>
                    {rest.map(spec => (
                        <div key={spec.label}>
                            <dt>{spec.label}</dt>
                            <dd>{spec.value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    )
}
