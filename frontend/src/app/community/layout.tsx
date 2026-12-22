import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Group trips", template: "%s | Safarnama" },
  description: "Join a trip another traveller is organising. Read the full day-by-day plan with places and costs, see the seats left, or copy the plan for yourself.",
  alternates: { canonical: "/community" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
