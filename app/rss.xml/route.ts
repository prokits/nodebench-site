import articles from "@/public/data/articles.json";
import reviews from "@/public/data/reviews.json";

export const dynamic = "force-static";

const origin = "https://nodebench.com/";

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function GET() {
  const items = [...reviews, ...articles.filter(item => item.type === "blog")]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .map(item => {
      const url = escapeXml(origin + item.url);
      return `<item>
        <title>${escapeXml(item.title)}</title>
        <link>${url}</link>
        <guid>${url}</guid>
        <pubDate>${new Date(item.date).toUTCString()}</pubDate>
        <description>${escapeXml(item.description)}</description>
      </item>`;
    });

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel>
      <title>nodebench</title>
      <link>${origin}</link>
      <description>Hardware reviews and articles from nodebench</description>
      ${items.join("\n")}
    </channel></rss>`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
