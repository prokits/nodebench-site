"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { Loader2 } from "lucide-react";
import posthog from "posthog-js";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/hooks/use-theme";
import { formatPrice, type Estimate } from "@/lib/printing/estimate";
import { contactSchema, type QuoteJob } from "@/lib/printing/quote";

type Contact = z.infer<typeof contactSchema>;

const steps = [
    "We check that your model will print well, then email you a final price.",
    "Reply to confirm, and attach your STL file.",
    "We print your part and let you know when it's ready.",
];

export default function QuoteForm({ job, estimate, summary }: { job: QuoteJob | null; estimate: Estimate | null; summary: string }) {
    const { toast } = useToast();
    const { theme } = useTheme();
    const turnstile = useRef<TurnstileInstance>(null);
    const [token, setToken] = useState<string>();
    const [sentTo, setSentTo] = useState<string | null>(null);

    const form = useForm<Contact>({
        resolver: zodResolver(contactSchema),
        defaultValues: { name: "", email: "", phone: "", notes: "" },
    });
    const { isSubmitting } = form.formState;

    async function sendRequest(values: Contact) {
        if (!job) return;

        const res = await fetch("/api/print-quote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...values, turnstileToken: token, job }),
        }).catch(() => null);

        if (!res?.ok) {
            const reply = res && res.status < 500 ? await res.json().catch(() => null) : null;
            toast({
                title: "Quote request not sent",
                description: reply?.message ?? "We couldn't save your request. Try again, or email contact@nodebench.com.",
            });
            turnstile.current?.reset();
            setToken(undefined);
            return;
        }

        posthog.capture("Print quote request", {
            material: job.material,
            source: job.part.source,
            quantity: job.quantity,
            estimate: estimate?.total,
        });
        setSentTo(values.email);
        form.reset();
        setToken(undefined);
    }

    return (
        <section
            id="quote"
            className="container max-w-7xl mx-auto px-6 mt-24 mb-24 scroll-mt-24 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_24rem]"
        >
            <div className="max-w-xl">
                <h2 className="text-2xl font-semibold tracking-tight">Request a quote</h2>
                <p className="mt-2 text-muted-foreground">We reply by email with a final price for your part.</p>

                {sentTo ? (
                    <div role="status" className="mt-8 border-l-4 border-brand_orange bg-surface px-5 py-5">
                        <p className="font-semibold">Quote request sent</p>
                        <p className="mt-1 text-sm">
                            We&apos;ll email {sentTo} with a final price and ask for your STL file.
                        </p>
                        <Button variant="outline" className="mt-4 rounded-none" onClick={() => setSentTo(null)}>
                            Send another request
                        </Button>
                    </div>
                ) : (
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(sendRequest)} className="mt-8 flex flex-col gap-4" noValidate>
                            <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                        <Input {...field} autoComplete="name" className="rounded-none" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            <FormField control={form.control} name="email" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email address</FormLabel>
                                    <FormControl>
                                        <Input {...field} type="email" autoComplete="email" className="rounded-none" />
                                    </FormControl>
                                    <FormDescription>We send the final price here.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            <FormField control={form.control} name="phone" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Phone (optional)</FormLabel>
                                    <FormControl>
                                        <Input {...field} type="tel" autoComplete="tel" className="rounded-none" />
                                    </FormControl>
                                    <FormDescription>If you&apos;d rather we call or message you.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            <FormField control={form.control} name="notes" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes (optional)</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} rows={4} className="rounded-none" />
                                    </FormControl>
                                    <FormDescription>Deadline, finish, how the part will be used, or anything else we should know.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            {/* Keyed by theme so the widget re-renders when the theme changes. */}
                            <Turnstile
                                key={theme}
                                ref={turnstile}
                                className="mt-2"
                                siteKey="0x4AAAAAAA4aVCLbIJuXc6yO"
                                options={{ theme }}
                                onSuccess={setToken}
                                onExpire={() => setToken(undefined)}
                            />

                            <p className="text-sm">
                                {job && estimate
                                    ? <>You&apos;re requesting {summary}, estimated at <strong className="tabular-nums">{formatPrice(estimate.total)}</strong>.</>
                                    : <span className="text-muted-foreground">Add your part above to send a quote request.</span>}
                            </p>

                            <Button type="submit" variant="brand" size="lg" disabled={!job || isSubmitting} className="w-full rounded-none sm:w-fit">
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="animate-spin" />
                                        Sending
                                    </>
                                ) : (
                                    "Send quote request"
                                )}
                            </Button>
                        </form>
                    </Form>
                )}
            </div>

            <div>
                <h3 className="text-lg font-semibold tracking-tight">What happens next</h3>
                <ol className="mt-4 space-y-4">
                    {steps.map((step, index) => (
                        <li key={step} className="flex gap-4">
                            <span className="grid size-7 shrink-0 place-items-center bg-brand_orange text-sm font-semibold text-white tabular-nums">
                                {index + 1}
                            </span>
                            <span className="pt-0.5 text-sm">{step}</span>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
