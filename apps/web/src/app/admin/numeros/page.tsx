import type { Metadata } from "next";

export const metadata: Metadata = {};

export default async function Numeros(_props: {
  searchParams: Promise<{ dias?: string | string[] }>;
}) {
  return null;
}
