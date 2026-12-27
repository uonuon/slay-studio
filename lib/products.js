// The handmade clip-in pieces sold on /shop.
// These are seeds only: the owner edits everything in the dashboard's Shop
// tab (settings.shop). A price of 0 hides the number and shows
// "Price on WhatsApp" — nothing here is a final price.
//
// The six pieces, names of photos and prices follow the owner's list of 27 Dec 2026.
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
      id: "p-curly", kind: "curly", active: true, price: 2500, listPrice: 3125,
      name: "Curly Clip-in Ponytail", nameAr: "ديل حصان كيرلي كليب",
      line: "Full, long curls down to the waist. Any colour, same price.",
      lineAr: "كيرلي كثيف وطويل لحد الوسط. أي لون بنفس السعر.",
      attach: "Pull your hair into a small high bun, then clip the piece on top.",
      attachAr: "لمّي شعرك كحكة صغيرة فوق، وركّبي القطعة عليها.",
      real: [R("s13"), R("s03"), R("s01"), R("s68"), R("s66"), R("s77"), R("s21"), R("s23"), R("s26"), R("s83"), R("s33")],
      ai: [C("burg-cafe"), C("curly-desert"), C("burg-rooftop"), C("curly-street-front")],
      before: R("s88"), after: R("s74"),
      extraName: "Curly fringe piece", extraNameAr: "قُصّة كيرلي", extraPrice: 250, extraImg: R("s11"),
    },
    {
      id: "p-boho", kind: "braids", wavy: true, active: true, price: 1400, listPrice: 1750,
      name: "Boho Wavy Braid Tie", nameAr: "توكة ضفاير بوهو ويفي",
      line: "Slim braids and loose wavy strands that fade from black to copper.",
      lineAr: "ضفاير رفيعة وخصل ويفي سايبة من الأسود للنحاسي.",
      attach: "The braids hang from a hair tie that goes around your bun.",
      attachAr: "الضفاير متعلقة في توكة بتتلف حوالين الكحكة.",
      real: [R("s07"), R("s55"), R("s60"), R("s61"), R("s58"), R("s54"), R("wavy")],
      ai: [C("boho-bench-front"), C("boho-redsea"), C("boho-studio-side")],
      before: R("s88"), after: R("s54"),
    },
    {
      id: "p-twin", kind: "braids", active: true, price: 800, listPrice: 1000,
      name: "Clip-in Braid", nameAr: "ضفيرة كليب",
      line: "A thick braid with a silver ring and coins. The price is for one braid.",
      lineAr: "ضفيرة تخينة بحلقة وعملات فضي. السعر للضفيرة الواحدة.",
      attach: "The braid clips by its silver ring onto a ring around your bun. Many wear two.",
      attachAr: "الضفيرة بتشبك بحلقتها الفضي في حلقة حوالين الكحكة. ناس كتير بتلبس اتنين.",
      real: [R("s05"), R("s38"), R("s39"), R("s41"), R("s36"), R("twin2")],
      ai: [C("twin-cairo")],
      before: R("s88"), after: R("s38"),
    },
    {
      id: "p-single", kind: "braids", active: true, price: 800, listPrice: 1000,
      name: "Braided Ponytail", nameAr: "ضفيرة ديل حصان",
      line: "One long braid on a hair tie, with gold charms.",
      lineAr: "ضفيرة واحدة طويلة على توكة، بإكسسوار دهبي.",
      attach: "The braid hangs from a hair tie that goes around your bun or ponytail.",
      attachAr: "الضفيرة متعلقة في توكة بتتلف حوالين الكحكة أو ديل الحصان.",
      real: [R("s10"), R("s15"), R("s17"), R("single")],
      ai: [],
      before: R("s87"), after: R("s15"),
    },
    {
      id: "p-multi", kind: "braids", active: true, price: 900, listPrice: 1125,
      name: "Full Braid Tie", nameAr: "توكة ضفاير كاملة",
      line: "Ten slim braids and twists in mixed colours, on one hair tie.",
      lineAr: "عشر ضفاير وتويست رفيعين بألوان مختلفة، على توكة واحدة.",
      attach: "The braids hang from a hair tie that goes around your bun.",
      attachAr: "الضفاير متعلقة في توكة بتتلف حوالين الكحكة.",
      real: [R("s08"), R("s46"), R("s51"), R("s50"), R("s44"), R("full")],
      ai: [C("multi-nubian")],
    },
    {
      id: "p-bubble", kind: "braids", active: true, price: 800, listPrice: 1000,
      name: "Bubble Braid Tie", nameAr: "توكة بابل",
      line: "Two bubble braids and two slim braids on a hair tie.",
      lineAr: "ضفيرتين بابل وضفيرتين رفيعين على توكة.",
      attach: "The braids hang from a hair tie that goes around your bun or ponytail.",
      attachAr: "الضفاير متعلقة في توكة بتتلف حوالين الكحكة أو ديل الحصان.",
      real: [R("bubble")], ai: [],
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
