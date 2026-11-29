import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Axiom — AI agents for customer experience",
  description:
    "Build, deploy, and improve AI agents that resolve customer support, sales, and product questions across chat, email, and voice.",
  keywords: [
    "AI customer support",
    "AI agents",
    "customer experience",
    "helpdesk",
    "conversational AI",
  ],
  openGraph: {
    title: "Axiom — AI agents for customer experience",
    description:
      "One platform to build, deploy, and improve AI agents across chat, email, and voice.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;600;700&family=Instrument+Serif:ital@0;1&family=IBM+Plex+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#F7F6F2" />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
