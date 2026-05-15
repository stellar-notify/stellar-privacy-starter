import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "stellar-privacy-starter | ZK Proof Demo",
  description:
    "Prove you are over 18 without revealing your age. A zero-knowledge proof demo on Stellar using Noir circuits and Soroban smart contracts.",
  openGraph: {
    title: "stellar-privacy-starter",
    description: "ZK/Privacy Primitives Boilerplate for Stellar",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
