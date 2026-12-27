// The handmade clip-in pieces sold on /shop.
// These are seeds only: the owner edits everything in the dashboard's Shop
// tab (settings.shop). A price of 0 hides the number and shows
// "Price on WhatsApp" — nothing here is a final price.
//
// Three pieces start with no real photo: the studio's photos of them show
// clients, so they wait for the owner to add them in the dashboard.
// Photos: `real` are the studio's own photos and always show first.
// `ai` are AI-made campaign images and are always labelled as AI on the site.
// `before`/`after` drive the "tap to clip it on" demo.
// Material costs are private: they live in the owner-only `private/shop`
// document, never in this file or in public settings.

const C = (n) => `/campaign/${n}.webp`;
const R = (n) => `/real/${n}.webp`;

export const ORDER_STATUSES = ["new", "deposit", "making", "ready", "delivered", "cancelled"];
// statuses that count as a real sale (money came in)
export const PAID_STATUSES = ["deposit", "making", "ready", "delivered"];

export const DEFAULT_SHOP = {
  enabled: true,
  depositPct: 50,   // paid first; the rest on delivery
  leadDays: 0,      // days to make a piece; 0 = "we confirm on WhatsApp"
  deliveryFee: 0,   // Cairo delivery; 0 = "we confirm on WhatsApp"
  products: [
    {
      id: "p-twin", kind: "braids", active: true, price: 0,
      name: "Twin Chunky Clip-in Braids", nameAr: "ضفيرتين كليب",
      line: "Two thick braids with silver rings and coins.",
      lineAr: "ضفيرتين تخان بحلقات وعملات فضي.",
      attach: "Each braid clips by its silver ring onto a ring around your bun.",
      attachAr: "كل ضفيرة بتشبك بحلقتها الفضي في حلقة حوالين الكحكة.",
      real: [R("twin")], ai: [C("twin-cairo")],
    },
    {
      id: "p-boho", kind: "braids", active: true, price: 0,
      name: "Black to Copper Boho Clip-in Braids", nameAr: "ضفاير بوهو أسود في نحاسي",
      line: "Slim braids and loose strands that fade from black to copper.",
      lineAr: "ضفاير رفيعة وخصل سايبة من الأسود للنحاسي.",
      attach: "The braids hang from a hair tie that goes around your bun.",
      attachAr: "الضفاير متعلقة في استك بيتلف حوالين الكحكة.",
      real: [R("boho")],
      ai: [C("boho-bench-front"), C("boho-bench-attach"), C("boho-studio-back"), C("boho-studio-side"), C("boho-bench-ends"), C("boho-studio-charms"), C("boho-bench-on"), C("boho-redsea"), C("boho-alone")],
      before: C("boho-studio-before"), after: C("boho-studio-side"),
    },
    {
      id: "p-multi", kind: "braids", active: true, price: 0,
      name: "Multicolor Clip-in Braids", nameAr: "ضفاير ملونة كليب",
      line: "Ten slim braids and twists in black, blonde, white and copper.",
      lineAr: "عشر ضفاير وتويست رفيعين: أسود، أشقر، أبيض ونحاسي.",
      attach: "The braids hang from a hair tie that goes around your bun.",
      attachAr: "الضفاير متعلقة في استك بيتلف حوالين الكحكة.",
      real: [], ai: [C("multi-nubian")],
    },
    {
      id: "p-curly", kind: "curly", active: true, price: 0,
      name: "Black Curly Clip-in Ponytail", nameAr: "ديل حصان كيرلي أسود كليب",
      line: "A full, long curly ponytail down to the waist.",
      lineAr: "ديل حصان كيرلي كثيف وطويل لحد الوسط.",
      attach: "Pull your hair into a small high bun, then clip the piece on top.",
      attachAr: "لمّي شعرك كحكة صغيرة فوق، وركّبي القطعة عليها.",
      real: [],
      ai: [C("curly-desert"), C("curly-street-front"), C("curly-desert-attach"), C("curly-desert-back"), C("curly-street-flip"), C("curly-desert-detail"), C("curly-street-on"), C("curly-alone")],
      before: C("curly-street-before"), after: C("curly-street-front"),
    },
    {
      id: "p-burg", kind: "curly", active: true, price: 0,
      name: "Black & Burgundy Curly Clip-in Ponytail", nameAr: "ديل حصان كيرلي أسود في عنابي كليب",
      line: "Black curls with cherry-burgundy sections, front and back.",
      lineAr: "كيرلي أسود بخصل عنابي، من قدام ومن ورا.",
      attach: "Pull your hair into a small high bun, then clip the piece on top.",
      attachAr: "لمّي شعرك كحكة صغيرة فوق، وركّبي القطعة عليها.",
      real: [],
      ai: [C("burg-cafe"), C("burg-front"), C("burg-attach"), C("burg-back"), C("burg-move"), C("burg-detail"), C("burg-on"), C("burg-rooftop"), C("burg-alone")],
      before: C("burg-before"), after: C("burg-attach"),
    },
  ],
};

// Photos of a product in display order: real first, then AI (flagged).
export const productPhotos = (p) => [
  ...(p.real || []).map((src) => ({ src, ai: false })),
  ...(p.ai || []).map((src) => ({ src, ai: true })),
];

// What is paid first for an order of `price` (0 when the price isn't set).
export const depositOf = (price, shop) =>
  price > 0 ? Math.round((price * (shop?.depositPct ?? 50)) / 100) : 0;
