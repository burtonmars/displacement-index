import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Newsreader } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-sans-face", subsets: ["latin"] });
const serif = Newsreader({ variable: "--font-serif-face", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: {
    default: "The Displacement Index",
    template: "%s · The Displacement Index",
  },
  description:
    "Calm, plain-language forecasts of how AI and robotics could change staffing in 133 occupations over the next decade.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 card px-3 py-2 text-sm"
        >
          Skip to content
        </a>
        <header className="border-b border-hairline">
          <nav className="mx-auto max-w-6xl px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
            <Link href="/" className="font-serif text-xl tracking-tight">
              The Displacement Index
            </Link>
            <ul className="flex items-center gap-5 text-sm text-ink-2">
              <li className="hidden sm:block">
                <Link href="/#explore" className="hover:text-ink">
                  Explore
                </Link>
              </li>
              <li className="hidden sm:block">
                <Link href="/#roles" className="hover:text-ink">
                  All roles
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-ink">
                  About the data
                </Link>
              </li>
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="border-t border-hairline mt-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 text-sm text-ink-2 grid gap-3 sm:grid-cols-[1fr_auto]">
            <p className="max-w-2xl leading-relaxed">
              These are illustrative, judgment-based scenarios for comparison — not measurements, and not predictions of
              how many people will lose work. Demand growth, redeployment and slower hiring can absorb productivity
              gains.
            </p>
            <Link href="/about" className="text-accent hover:underline sm:self-start">
              How these estimates were made →
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
