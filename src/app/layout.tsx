import type { Metadata } from "next";
import { CartDrawer } from "@/components/cart-drawer";
import { ChatWidget } from "@/components/chat-widget";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { getPlants } from "@/lib/plants";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Diary SAHA-win HAPPY LEAF", template: "%s | Diary SAHA-win HAPPY LEAF" },
  description: "Plant nursery in Tiruchirappalli, delivering locally and across India.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const entries = (await getPlants()).map((p) => ({
    code: p.code,
    name: p.name,
    tamilName: p.tamilName,
    image: p.image,
    price: p.prices.Small,
  }));

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Header entries={entries} />
        <main className="flex-1">{children}</main>
        <Footer />
        <CartDrawer />
        <ChatWidget />
      </body>
    </html>
  );
}
