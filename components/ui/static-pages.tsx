import { cn } from "@/lib/utils";

export function Title({ title, className }: { title: string, className?: string }) {
    return (
        <h1 className={cn(
            "display text-[clamp(2rem,3.6vw,2.875rem)] tracking-[-0.04em] mt-10 mb-6 md:mt-14 md:mb-8",
            className
        )}>{title}</h1>
    )
}

export function Subtitle({ subtitle, className }: { subtitle: string, className?: string }) {
    return (
        <h2 className={cn(
            "text-xl mt-10 mb-2 font-semibold tracking-tight",
            className
        )}>{subtitle}</h2>
    )
}

export function Main({ children }: { children: React.ReactNode }) {
    return (
        <main className="site-width mb-20 pt-2">
            {children}
        </main>
    )
}

export function Paragraph({ children, className }: { children?: React.ReactNode, className?: string }) {
    return (
        <p className={cn(
            "mb-6 max-w-[82ch]",
            className
        )}>{children}</p>
    )
}