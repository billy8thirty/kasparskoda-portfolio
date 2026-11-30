import type { Metadata } from "next";

// Keep the admin (login and panel) out of search engines.
export const metadata: Metadata = {
  title: "Admin · Kaspar Skoda",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
