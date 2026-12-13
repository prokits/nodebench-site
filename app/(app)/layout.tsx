import type { Metadata } from "next";
import Navbar from "../_components/Navbar";
import Footer from "../_components/Footer";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: { default: "nodebench.com", template: "%s | nodebench" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
      <Toaster />
      <Footer />
    </>
  );
}
