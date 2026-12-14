import { db } from "@/db";
import { printQuotes } from "@/db/schema";
import PostHogClient from "@/app/posthog";
import { estimatePrint, formatSize } from "@/lib/printing/estimate";
import { quoteRequestSchema } from "@/lib/printing/quote";

// Only enforced when TURNSTILE_SECRET_KEY is set, so local development works without it.
async function passesTurnstile(token: string | undefined, req: Request) {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) return true;
    if (!token) return false;

    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0];
    if (ip) body.append("remoteip", ip.trim());

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const outcome = await res.json();
    return outcome.success === true;
}

export async function POST(req: Request) {
    let body: unknown;
    try {
        body = await req.json();
    } catch {
        return Response.json({ message: "Error parsing request." }, { status: 400 });
    }

    const parsed = quoteRequestSchema.safeParse(body);
    if (!parsed.success) {
        return Response.json({ message: "Missing or invalid fields.", issues: parsed.error.flatten() }, { status: 400 });
    }

    const { name, email, phone, notes, turnstileToken, job } = parsed.data;

    if (!(await passesTurnstile(turnstileToken, req))) {
        return Response.json({ message: "The spam check didn't pass. Complete it and send the request again." }, { status: 400 });
    }

    const { part } = job;
    const estimate = estimatePrint(part, job);
    const isModel = part.source === "model";

    try {
        await db.insert(printQuotes).values({
            name,
            email,
            phone: phone || null,
            notes: notes || null,
            source: part.source,
            fileName: isModel ? part.fileName : null,
            dimensions: isModel ? formatSize(part.sizeMm) : null,
            volumeCm3: isModel ? part.volumeMm3 / 1000 : null,
            material: job.material,
            colour: job.colour,
            quality: isModel ? job.quality : null,
            infill: isModel ? job.infill : null,
            supports: isModel ? job.supports : null,
            quantity: job.quantity,
            gramsPerPart: estimate.gramsPerPart,
            minutesPerPart: estimate.minutesPerPart,
            estimateInr: estimate.total,
        });
    } catch (e) {
        console.error(e);
        return Response.json({ message: "Error adding to database" }, { status: 500 });
    }

    // The request is saved by now, so an analytics failure shouldn't tell the customer it failed.
    try {
        const posthog = PostHogClient();
        posthog.capture({
            distinctId: email,
            event: 'Print quote saved to db',
            properties: { material: job.material, source: part.source, quantity: job.quantity, estimate: estimate.total },
        });
        await posthog.shutdown();
    } catch (e) {
        console.error(e);
    }

    return Response.json({ message: "Quote request received.", estimate: estimate.total });
}
