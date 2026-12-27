// /shop — handmade clip-in pieces (braids and curly ponytails).
// Static shell with SEO metadata; the pieces load client-side from settings.
import Shop from "@/components/Shop";

const TITLE = "Clip-in Braids & Curly Ponytails, handmade in Cairo · قطع كليب معمولة بالإيد";
const DESC =
  "Handmade clip-in hair pieces by Slay Studio, New Cairo: chunky braids, boho braids and curly ponytails that clip onto your own hair in a minute. Made after you order. Studio pickup or delivery in Cairo. قطع كليب معمولة بالإيد: ضفاير وديل حصان كيرلي بتتركب في دقيقة. استلام من الاستوديو أو توصيل جوه القاهرة.";

export const metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: "https://slay-studio.com/shop" },
  openGraph: {
    title: TITLE,
    description: DESC,
    url: "https://slay-studio.com/shop",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Slay Studio clip-in pieces" }],
  },
};

export default function ShopPage() {
  return <Shop />;
}
