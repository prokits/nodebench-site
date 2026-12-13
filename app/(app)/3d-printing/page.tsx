import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { materials, printingConfig, qualities } from "@/config/printing";
import { formatPrice } from "@/lib/printing/estimate";
import Calculator from "./_components/Calculator";
import styles from "./print.module.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
    title: "3D Printing Service",
    description: "FDM 3D printing in PLA, PETG, ABS, ASA and TPU. Upload an STL to price your part, then send a quote request.",
};

const materialNames = Object.values(materials).map((material) => material.name);
const layerHeights = Object.values(qualities).map((quality) => quality.layerHeightMm.toFixed(2));
const { x, y, z } = printingConfig.buildVolumeMm;

const specs = [
    { term: "Build volume", detail: `${x} × ${y} × ${z} mm` },
    { term: "Layer height", detail: `${layerHeights[0]} to ${layerHeights[layerHeights.length - 1]} mm` },
    { term: "Machine time", detail: `${formatPrice(printingConfig.machineRatePerHour)} per hour` },
    { term: "Minimum order", detail: formatPrice(printingConfig.minimumOrder) },
];

export default function PrintingPage() {
    return (
        <main className={archivo.variable}>
            <section className="container max-w-7xl mx-auto px-6 pt-8 md:pt-14">
                <h1 className={styles.headline}>
                    <span className="block">Send us a model.</span>
                    <span className="block">We&apos;ll print it.</span>
                </h1>

                <div className="mt-8 md:mt-12 grid gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                    <div>
                        <p className="max-w-[54ch] text-lg leading-relaxed">
                            FDM printing in {materialNames.slice(0, -1).join(", ")} and {materialNames[materialNames.length - 1]}.
                            Upload an STL to see what your part will cost, then send us a quote request.
                        </p>
                        <a
                            href="#estimate"
                            className="mt-6 inline-flex h-10 items-center bg-brand_orange px-8 text-sm font-semibold text-white transition-colors hover:bg-brand_orange/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            Get a price
                        </a>
                    </div>

                    <dl className="grid grid-cols-2 gap-x-10 gap-y-5 text-sm">
                        {specs.map((spec) => (
                            <div key={spec.term}>
                                <dt className="text-muted-foreground">{spec.term}</dt>
                                <dd className="mt-0.5 font-semibold tabular-nums">{spec.detail}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            <Calculator />
        </main>
    );
}
