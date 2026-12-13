import type { Metadata } from "next";

export const metadata: Metadata = {
    title: {
        default: "nodebench.com",
        template: "%s | nodebench",
    }
};

export default function ArticlesPageLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="site-width mb-20">
            {children}
        </div>
    );
}
