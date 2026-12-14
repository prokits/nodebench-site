"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Minus, Plus, Upload } from "lucide-react";
import { colourSwatches, infills, materials, printingConfig, qualities, type MaterialId, type QualityId } from "@/config/printing";
import {
    estimatePrint,
    fitsBuildVolume,
    formatDuration,
    formatGrams,
    formatPrice,
    formatRate,
    formatSize,
    type Estimate,
    type Part,
} from "@/lib/printing/estimate";
import { measureMesh, parseStl, StlError, type Measurements } from "@/lib/printing/stl";
import type { QuoteJob } from "@/lib/printing/quote";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import PartPreview from "./PartPreview";
import QuoteForm from "./QuoteForm";
import styles from "../print.module.css";

type Source = Part["source"];
type Units = "mm" | "cm" | "in";
type Model = { fileName: string; positions: Float32Array; raw: Measurements };

const unitScales: Record<Units, number> = { mm: 1, cm: 10, in: 25.4 };
const unitNames: Record<Units, string> = { mm: "Millimetres", cm: "Centimetres", in: "Inches" };
const materialIds = Object.keys(materials) as MaterialId[];
const qualityIds = Object.keys(qualities) as QualityId[];
const { x: buildX, y: buildY, z: buildZ } = printingConfig.buildVolumeMm;

const choice =
    "relative cursor-pointer transition-colors hover:bg-surface has-[:checked]:bg-brand_orange-light/30 " +
    "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ring";
// Selected options get the site's fill-plus-edge treatment: a pink tint and an orange bar.
const segmentChecked = "has-[:checked]:shadow-[inset_0_-3px_0_hsl(var(--brand-orange))]";
const rowChecked = "has-[:checked]:shadow-[inset_3px_0_0_hsl(var(--brand-orange))]";

function Radio<T extends string | number>({ name, value, current, onSelect }: {
    name: string;
    value: T;
    current: T;
    onSelect: (value: T) => void;
}) {
    return <input type="radio" className="sr-only" name={name} checked={value === current} onChange={() => onSelect(value)} />;
}

function Group({ legend, children }: { legend: string; children: React.ReactNode }) {
    return (
        <fieldset>
            <legend className="mb-3 text-lg font-semibold tracking-tight">{legend}</legend>
            {children}
        </fieldset>
    );
}

function Warning({ children }: { children: React.ReactNode }) {
    return (
        <p className="mt-4 flex gap-2 bg-brand_orange-light/30 px-4 py-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand_orange" aria-hidden />
            <span>{children}</span>
        </p>
    );
}

function LineItem({ label, detail, amount }: { label: string; detail: string; amount: number }) {
    return (
        <tr className="align-top">
            <td className="py-1.5 pr-4">
                <span className="block font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{detail}</span>
            </td>
            <td className="py-1.5 text-right">{formatPrice(amount)}</td>
        </tr>
    );
}

const toQuantity = (text: string) => Math.min(printingConfig.maxQuantity, Math.max(1, parseInt(text) || 1));

function goToQuote(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("quote")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    document.querySelector<HTMLInputElement>('#quote input[name="name"]')?.focus({ preventScroll: true });
}

const ctaClass =
    "flex h-10 items-center justify-center bg-brand_orange px-6 text-sm font-semibold text-white transition-colors hover:bg-brand_orange/90 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function Calculator() {
    const fileInput = useRef<HTMLInputElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const [source, setSource] = useState<Source>("model");
    const [model, setModel] = useState<Model | null>(null);
    const [units, setUnits] = useState<Units>("mm");
    const [fileError, setFileError] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const [grams, setGrams] = useState("");
    const [hours, setHours] = useState("");
    const [minutes, setMinutes] = useState("");
    const [material, setMaterial] = useState<MaterialId>("pla");
    const [colour, setColour] = useState<string>(materials.pla.colours[0]);
    const [quality, setQuality] = useState<QualityId>("standard");
    const [infill, setInfill] = useState<number>(25);
    const [supports, setSupports] = useState(false);
    const [quantityText, setQuantityText] = useState("1");
    const [panelVisible, setPanelVisible] = useState(true);

    const quantity = toQuantity(quantityText);
    const scale = unitScales[units];
    const sizeMm = model && { x: model.raw.size.x * scale, y: model.raw.size.y * scale, z: model.raw.size.z * scale };
    const volumeMm3 = model ? model.raw.volume * scale ** 3 : 0;
    const areaMm2 = model ? model.raw.area * scale ** 2 : 0;
    const slicedGrams = parseFloat(grams) || 0;
    const slicedMinutes = (parseFloat(hours) || 0) * 60 + (parseFloat(minutes) || 0);

    let job: QuoteJob | null = null;
    if (source === "model" && model?.raw.solid && sizeMm) {
        job = { part: { source, fileName: model.fileName, volumeMm3, areaMm2, sizeMm }, material, colour, quality, infill, supports, quantity };
    } else if (source === "sliced" && slicedGrams > 0 && slicedMinutes > 0) {
        job = { part: { source, grams: slicedGrams, minutes: slicedMinutes }, material, colour, quality, infill, supports, quantity };
    }
    const estimate: Estimate | null = job && estimatePrint(job.part, job);

    // On small screens the estimate sits below the options, so a bar keeps the total in view.
    useEffect(() => {
        const panel = panelRef.current;
        const quote = document.getElementById("quote");
        if (!panel || !quote) return;
        const seen = new Map<Element, boolean>();
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => seen.set(entry.target, entry.isIntersecting));
            setPanelVisible([...seen.values()].some(Boolean));
        });
        observer.observe(panel);
        observer.observe(quote);
        return () => observer.disconnect();
    }, []);

    async function readFile(file: File | undefined) {
        if (!file) return;
        setFileError(null);
        if (!/\.stl$/i.test(file.name)) {
            setFileError(`${file.name} isn't an STL file. Export your model as STL from your CAD app, then upload it here.`);
            return;
        }
        if (file.size > printingConfig.maxFileSizeMb * 1024 * 1024) {
            setFileError(`This file is ${Math.round(file.size / 1024 / 1024)} MB, over the ${printingConfig.maxFileSizeMb} MB limit. Enter the weight and time from your slicer instead.`);
            return;
        }
        try {
            const positions = parseStl(await file.arrayBuffer());
            setModel({ fileName: file.name, positions, raw: measureMesh(positions) });
            setUnits("mm");
        } catch (error) {
            setFileError(error instanceof StlError ? error.message : "This file couldn't be read. Export it again and retry.");
        }
    }

    function chooseMaterial(id: MaterialId) {
        setMaterial(id);
        const available: readonly string[] = materials[id].colours;
        if (!available.includes(colour)) setColour(available[0]);
    }

    const tooBig = sizeMm && !fitsBuildVolume(sizeMm);
    const tiny = sizeMm && units === "mm" && Math.max(sizeMm.x, sizeMm.y, sizeMm.z) < 3;
    const summary = [
        `${quantity} × ${materials[material].name} in ${colour.toLowerCase()}`,
        source === "model" && `${qualities[quality].layerHeightMm.toFixed(2)} mm layers`,
        source === "model" && `${infill}% infill`,
        source === "model" && supports && "with supports",
    ].filter(Boolean).join(", ");

    return (
        <>
            <section id="estimate" className="container max-w-7xl mx-auto px-6 mt-20 md:mt-28 scroll-mt-24">
                <h2 className="text-2xl font-semibold tracking-tight">Price your part</h2>

                <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_24rem]">
                    <div className="min-w-0 space-y-12">
                        <Group legend="Your part">
                            <div className="grid max-w-lg grid-cols-2 bg-surface-subtle">
                                {([
                                    ["model", "Upload an STL", "We measure it for you"],
                                    ["sliced", "Enter weight and time", "From your own slicer"],
                                ] as const).map(([value, name, note]) => (
                                    <label key={value} className={cn(choice, segmentChecked, "px-4 py-3")}>
                                        <Radio name="source" value={value} current={source} onSelect={setSource} />
                                        <span className="block text-sm font-semibold">{name}</span>
                                        <span className="block text-xs text-muted-foreground">{note}</span>
                                    </label>
                                ))}
                            </div>

                            <input
                                ref={fileInput}
                                id="stl-file"
                                type="file"
                                accept=".stl,model/stl"
                                className="peer sr-only"
                                tabIndex={source === "model" && !model ? 0 : -1}
                                onChange={(event) => {
                                    readFile(event.target.files?.[0]);
                                    event.target.value = "";
                                }}
                            />

                            {source === "model" && !model && (
                                <label
                                    htmlFor="stl-file"
                                    onDragOver={(event) => {
                                        event.preventDefault();
                                        setDragging(true);
                                    }}
                                    onDragLeave={() => setDragging(false)}
                                    onDrop={(event) => {
                                        event.preventDefault();
                                        setDragging(false);
                                        readFile(event.dataTransfer.files[0]);
                                    }}
                                    className={cn(
                                        "mt-4 flex cursor-pointer flex-col items-center justify-center gap-3 border-2 border-dashed border-foreground/20 bg-surface-subtle px-6 py-14 text-center transition-colors hover:border-brand_orange",
                                        "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                                        dragging && "border-brand_orange bg-brand_orange-light/30"
                                    )}
                                >
                                    <Upload className="size-6 text-brand_orange" aria-hidden />
                                    <span className="font-semibold">Drop an STL file here, or choose one</span>
                                    <span className="text-sm text-muted-foreground">
                                        Up to {printingConfig.maxFileSizeMb} MB. Your file stays on your device; we measure it in your browser.
                                    </span>
                                </label>
                            )}

                            {source === "model" && model && sizeMm && (
                                <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1fr)_13rem]">
                                    <PartPreview
                                        positions={model.positions}
                                        unitScale={scale}
                                        colour={colour}
                                        label={`Preview of ${model.fileName} in ${colour.toLowerCase()}`}
                                    />
                                    <div className="text-sm">
                                        <p className="break-all font-semibold">{model.fileName}</p>
                                        <dl className="mt-3 space-y-3">
                                            <div>
                                                <dt className="text-muted-foreground">Size</dt>
                                                <dd className="tabular-nums">{formatSize(sizeMm)}</dd>
                                            </div>
                                            <div>
                                                <dt className="text-muted-foreground">Volume</dt>
                                                <dd className="tabular-nums">
                                                    {model.raw.solid ? `${(volumeMm3 / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 })} cm³` : "Couldn't measure"}
                                                </dd>
                                            </div>
                                        </dl>
                                        <Label htmlFor="stl-units" className="mt-4 block font-normal text-muted-foreground">File units</Label>
                                        <Select value={units} onValueChange={(value) => setUnits(value as Units)}>
                                            <SelectTrigger id="stl-units" className="mt-1.5 rounded-none">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {(Object.keys(unitScales) as Units[]).map((unit) => (
                                                    <SelectItem key={unit} value={unit}>{unitNames[unit]}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <button
                                            type="button"
                                            onClick={() => fileInput.current?.click()}
                                            className="mt-4 font-semibold text-brand_orange underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        >
                                            Choose a different file
                                        </button>
                                    </div>
                                </div>
                            )}

                            {source === "model" && fileError && <Warning>{fileError}</Warning>}
                            {source === "model" && model && !model.raw.solid && (
                                <Warning>
                                    We couldn&apos;t measure this model&apos;s volume. It may have holes or flipped faces.{" "}
                                    <button type="button" className="font-semibold underline underline-offset-4" onClick={() => setSource("sliced")}>
                                        Enter the weight and time from your slicer
                                    </button>{" "}
                                    instead.
                                </Warning>
                            )}
                            {tooBig && (
                                <Warning>
                                    This part is bigger than our {buildX} × {buildY} × {buildZ} mm build volume. We can print it in sections
                                    and join them. Mention it in your notes when you request a quote.
                                </Warning>
                            )}
                            {tiny && (
                                <Warning>
                                    This part is under 3 mm across. If your file was exported in centimetres or inches, change the file units.
                                </Warning>
                            )}

                            {source === "sliced" && (
                                <div className="mt-4">
                                    <div className="grid max-w-lg grid-cols-3 gap-4">
                                        {([
                                            ["print-grams", "Weight (g)", grams, setGrams, "0.1"],
                                            ["print-hours", "Hours", hours, setHours, "1"],
                                            ["print-minutes", "Minutes", minutes, setMinutes, "1"],
                                        ] as const).map(([id, label, value, setValue, step]) => (
                                            <div key={id}>
                                                <Label htmlFor={id}>{label}</Label>
                                                <Input
                                                    id={id}
                                                    type="number"
                                                    inputMode="decimal"
                                                    min="0"
                                                    step={step}
                                                    value={value}
                                                    onChange={(event) => setValue(event.target.value)}
                                                    className="mt-1.5 rounded-none tabular-nums"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        Use your slicer&apos;s estimate for one part, with supports included.
                                    </p>
                                </div>
                            )}
                        </Group>

                        <Group legend="Material">
                            <div className="divide-y divide-background bg-surface-subtle">
                                {materialIds.map((id) => (
                                    <label key={id} className={cn(choice, rowChecked, "flex items-baseline gap-4 px-4 py-3")}>
                                        <Radio name="material" value={id} current={material} onSelect={chooseMaterial} />
                                        <span className="w-14 shrink-0 font-semibold">{materials[id].name}</span>
                                        <span className="min-w-0 flex-1 text-sm text-muted-foreground">{materials[id].use}</span>
                                        <span className="shrink-0 text-sm tabular-nums">{formatRate(materials[id].pricePerGram)}/g</span>
                                    </label>
                                ))}
                            </div>
                        </Group>

                        <Group legend="Colour">
                            <div className="flex flex-wrap gap-x-2 gap-y-4">
                                {materials[material].colours.map((name) => (
                                    <label key={name} className="flex w-16 cursor-pointer flex-col items-center gap-2 text-center">
                                        <input
                                            type="radio"
                                            name="colour"
                                            className="peer sr-only"
                                            checked={colour === name}
                                            onChange={() => setColour(name)}
                                        />
                                        <span
                                            aria-hidden
                                            style={{ background: colourSwatches[name] }}
                                            className="size-9 rounded-full border border-foreground/15 ring-offset-2 ring-offset-background transition-shadow peer-checked:ring-2 peer-checked:ring-brand_orange peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                                        />
                                        <span className="text-xs peer-checked:font-semibold">{name}</span>
                                    </label>
                                ))}
                            </div>
                        </Group>

                        {source === "model" && (
                            <Group legend="Print settings">
                                <div className="space-y-6">
                                <fieldset>
                                    <legend className="mb-2 text-sm font-medium">Quality</legend>
                                    <div className="grid grid-cols-3 bg-surface-subtle">
                                        {qualityIds.map((id) => (
                                            <label key={id} className={cn(choice, segmentChecked, "px-3 py-3 sm:px-4")}>
                                                <Radio name="quality" value={id} current={quality} onSelect={setQuality} />
                                                <span className="block text-sm font-semibold">{qualities[id].name}</span>
                                                <span className="block text-xs tabular-nums">{qualities[id].layerHeightMm.toFixed(2)} mm layers</span>
                                                <span className="mt-1 hidden text-xs text-muted-foreground sm:block">{qualities[id].note}</span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>

                                <fieldset>
                                    <legend className="mb-2 text-sm font-medium">Strength</legend>
                                    <div className="grid grid-cols-2 bg-surface-subtle sm:grid-cols-4">
                                        {infills.map((option) => (
                                            <label key={option.percent} className={cn(choice, segmentChecked, "px-3 py-3 sm:px-4")}>
                                                <Radio name="infill" value={option.percent as number} current={infill} onSelect={setInfill} />
                                                <span className="block text-sm font-semibold">{option.name}</span>
                                                <span className="block text-xs tabular-nums">{option.percent}% infill</span>
                                                <span className="mt-1 block text-xs text-muted-foreground">{option.note}</span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>

                                <label className="flex max-w-lg cursor-pointer gap-3">
                                    <input
                                        type="checkbox"
                                        checked={supports}
                                        onChange={(event) => setSupports(event.target.checked)}
                                        className="mt-0.5 size-4 shrink-0 accent-brand_orange"
                                    />
                                    <span>
                                        <span className="block text-sm font-medium">Add supports</span>
                                        <span className="block text-sm text-muted-foreground">
                                            Needed for overhangs steeper than 45°. Not sure? Leave it off and we&apos;ll tell you if your part needs them.
                                        </span>
                                    </span>
                                </label>
                                </div>
                            </Group>
                        )}

                        <Group legend="Quantity">
                            <div className="flex w-fit items-stretch">
                                <button
                                    type="button"
                                    aria-label="One fewer"
                                    disabled={quantity <= 1}
                                    onClick={() => setQuantityText((text) => String(toQuantity(text) - 1))}
                                    className="grid size-9 place-items-center bg-surface transition-colors hover:bg-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                                >
                                    <Minus className="size-4" aria-hidden />
                                </button>
                                <Input
                                    aria-label="Quantity"
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={printingConfig.maxQuantity}
                                    value={quantityText}
                                    onChange={(event) => setQuantityText(event.target.value)}
                                    onBlur={() => setQuantityText(String(quantity))}
                                    className="h-9 w-16 rounded-none border-x-0 text-center tabular-nums shadow-none"
                                />
                                <button
                                    type="button"
                                    aria-label="One more"
                                    disabled={quantity >= printingConfig.maxQuantity}
                                    onClick={() => setQuantityText((text) => String(toQuantity(text) + 1))}
                                    className="grid size-9 place-items-center bg-surface transition-colors hover:bg-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                                >
                                    <Plus className="size-4" aria-hidden />
                                </button>
                            </div>
                            <p className="mt-3 text-sm text-muted-foreground">
                                Up to {printingConfig.maxQuantity} per request. For larger runs, ask in your notes.
                            </p>
                        </Group>
                    </div>

                    <aside className="self-start lg:sticky lg:top-24">
                        <div ref={panelRef} className="bg-surface">
                            <div className="bg-brand_orange px-4 py-2 font-semibold text-white">Estimate</div>
                            <div className="p-4">
                                {estimate ? (
                                    <>
                                        <table className="w-full text-sm tabular-nums">
                                            <tbody>
                                                <LineItem
                                                    label="Material"
                                                    detail={`${formatGrams(estimate.gramsPerPart)} of ${materials[material].name}${quantity > 1 ? ` × ${quantity}` : ""}`}
                                                    amount={estimate.materialCost}
                                                />
                                                <LineItem
                                                    label="Machine time"
                                                    detail={`${formatDuration(estimate.minutesPerPart)}${quantity > 1 ? ` × ${quantity}` : ""}, at ${formatPrice(printingConfig.machineRatePerHour)}/h`}
                                                    amount={estimate.machineCost}
                                                />
                                                <LineItem label="Setup" detail="Once per order" amount={estimate.setupFee} />
                                                {estimate.minimumTopUp > 0 && (
                                                    <LineItem
                                                        label="Minimum order"
                                                        detail={`Orders start at ${formatPrice(printingConfig.minimumOrder)}`}
                                                        amount={estimate.minimumTopUp}
                                                    />
                                                )}
                                            </tbody>
                                        </table>
                                        <div aria-live="polite" aria-atomic className="mt-3 flex items-baseline justify-between gap-4 border-t border-foreground/15 pt-4">
                                            <span className="font-semibold">Total</span>
                                            <span className={cn(styles.display, "text-4xl")}>{formatPrice(estimate.total)}</span>
                                        </div>
                                        <p className="mt-2 text-xs text-muted-foreground">{summary}</p>
                                        <a href="#quote" onClick={goToQuote} className={cn(ctaClass, "mt-6 w-full")}>
                                            Request a quote
                                        </a>
                                    </>
                                ) : (
                                    <p className="py-6 text-sm">
                                        {source === "model"
                                            ? "Upload an STL file to see a price."
                                            : "Enter the weight and print time for one part to see a price."}
                                    </p>
                                )}
                                <p className="mt-4 text-xs text-muted-foreground">
                                    Based on our standard rates. We confirm the final price after checking your file.
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </section>

            <QuoteForm job={job} estimate={estimate} summary={summary} />

            {estimate && !panelVisible && (
                <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t-4 border-brand_orange bg-background px-6 py-3 lg:hidden">
                    <div>
                        <span className="block text-xs text-muted-foreground">Estimate</span>
                        <span className={cn(styles.display, "text-xl")}>{formatPrice(estimate.total)}</span>
                    </div>
                    <a href="#quote" onClick={goToQuote} className={ctaClass}>Request a quote</a>
                </div>
            )}
        </>
    );
}
