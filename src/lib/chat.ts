import { BUSINESS } from "./business";
import { expand, isTamil, matchScore, tokenize } from "./search";
import { FREE_DELIVERY_THRESHOLD, formatPrice } from "./shop";
import type { Plant } from "./types";

export type ChatReply = { reply: string; plants: Plant[] };

const MAX_CARDS = 4;
const NON_PLANTS = ["Pots & Planters", "Soil & Care"];

// Checked in order: "cactus soil" is a soil question, not a cactus one.
const CATEGORY_RULES: [string, RegExp][] = [
  ["Soil & Care", /\b(soil|fertili[sz]er|compost|manure|uram|mann|tools?|pesticide)\b|உரம்|மண்(?!\s*தொட்டி)/],
  ["Pots & Planters", /\b(pots?|planters?|thotti|grow ?bags?)\b|தொட்டி/],
  ["Succulents & Cacti", /\b(succulents?|cactus|cacti|kalli)\b|கள்ளி/],
  ["Flowering Plants", /\b(flowering|flowers?|poo|pookal|poo ?chedi)\b|பூ(?:\s|ச்|க்|$)/],
  ["Fruit & Herbal", /\b(fruits?|herbs?|herbal|medicinal|mooligai|pazham|pala)\b|பழ|மூலிகை/],
  ["Indoor Plants", /\b(indoor|house ?plants?|veetu(kku)? ulla|ulla)\b|உட்புற|வீட்டுக்குள்/],
];

// Words that carry intent rather than naming a plant.
const STOP_WORDS = new Set(
  `a an and any are best budget can care chedi do evlo evvalavu flower flowering flowers for friendly from fruit
  get give good have herb herbal home house how i im in indoor irukka iruka is it kulla light looking low me much
  my need of on or outdoor pet plant plants please price rate recommend rs rupees safe show some suggest sun
  sunlight the there to under vendum venum vilai want water watering what which with within without you less bright
  full shade room bedroom office balcony terrace dog cat kids easy செடி விலை வேண்டும்`.split(/\s+/),
);

function parseBudget(text: string): number | null {
  const before = /(?:under|below|within|less than|upto|up to|budget(?: of| is)?|max)\s*(?:rs\.?|₹|inr)?\s*(\d{2,6})/;
  const after = /(\d{2,6})\s*(?:rs\.?|rupees?|rubai|ரூபாய்)?\s*(?:-?\s*(?:kku|ku|க்கு)?\s*(?:kulla|kulle|ulla|keela)|க்குள்|under|below|budget)/;
  const match = text.match(before) ?? text.match(after) ?? text.match(/(?:₹|\brs\.?)\s*(\d{2,6})/);
  return match ? Number(match[1]) : null;
}

const describe = (p: Plant) =>
  `${p.name}: Small ${formatPrice(p.prices.Small)}, Medium ${formatPrice(p.prices.Medium)}, Large ${formatPrice(p.prices.Large)}`;

function careSummary(p: Plant) {
  const lines = [
    p.sunlight !== "N/A" && `Light: ${p.sunlight}`,
    p.watering !== "N/A" && `Water: ${p.watering}`,
    p.careTip && `Tip: ${p.careTip}`,
  ].filter(Boolean);
  return `${p.name}\n${lines.join("\n")}`;
}

export function answerEnquiry(message: string, plants: Plant[]): ChatReply {
  const text = message.normalize("NFC").toLowerCase();

  // Narrow phrases, so care questions ("what time to water", "best location for tulsi") still reach the catalog.
  if (/\b(address|directions? to|where (is|are) (you|your|the (shop|nursery))|(your|shop|nursery) location|enga irukk\w*|(shop|nursery|opening|business|working) (timings?|hours|time)|^timings?|your (timings?|hours)|are you open|open (today|now|on)|what time (do|are) you|phone|contact|call you|whats ?app|instagram|insta id|visit)\b|முகவரி|தொடர்பு|கடை (எங்கே|நேரம்)|திறக்கும் நேரம்/.test(text)) {
    return {
      reply:
        `${BUSINESS.name}\n${BUSINESS.address}\n` +
        `Hours: ${BUSINESS.hours}\nPhone / WhatsApp: ${BUSINESS.phone}\nInstagram: ${BUSINESS.instagram}`,
      plants: [],
    };
  }

  if (/\b(deliver\w*|shipping|courier|tracking|cod|cash on|payment)\b|டெலிவரி/.test(text)) {
    return {
      reply:
        `Trichy (620xxx) orders get live GPS tracking, and delivery is free from ${formatPrice(FREE_DELIVERY_THRESHOLD)}. ` +
        "Other pincodes are sent by courier with AWB tracking. Payment is online only (Razorpay); there is no cash on delivery.",
      plants: [],
    };
  }

  const budget = parseBudget(text);
  const category = CATEGORY_RULES.find(([, rule]) => rule.test(text))?.[0];
  const petSafe = /\b(pet|pets|dogs?|cats?|naai|poonai)\b|நாய்|பூனை/.test(text);
  const lowLight = /\b(low[ -]light|less light|shade|nizhal|no sun(light)?|dark|bedroom|veyil illa\w*)\b|நிழல்/.test(text);
  const fullSun = !lowLight && /\b(full sun|direct sun\w*|bright sun|sunny|veyil|terrace|maadi)\b|வெயில்/.test(text);
  const lowWater = /\b(low water|less water\w*|little water|kammi (thanni|thanneer)|thanni kammi)\b/.test(text);
  const asksCare = /\b(care|water\w*|thanni|thanneer|sunlight|grow|maintain|valarp\w*)\b|பராமரி|தண்ணீர்/.test(text);

  // Name words: ones that match a plant exactly, as a synonym, or by a long enough prefix.
  const tokens = tokenize(text).filter((t) => !STOP_WORDS.has(t) && !/^\d+$/.test(t));
  const nameTokens = tokens.filter((t) => {
    const strong = t.length >= 4 || isTamil(t) || expand(t).length > 1;
    return plants.some((p) => matchScore(p, t) >= (strong ? 2 : 3));
  });

  const hasFilter = budget !== null || category || petSafe || lowLight || fullSun || lowWater;

  if (!nameTokens.length && !hasFilter) {
    const greeting = /\b(hi|hello|hey|vanakkam)\b|வணக்கம்/.test(text);
    return {
      reply: greeting
        ? "Vanakkam! Ask me for a plant by name (English, Tamil or Tanglish), or say something like \"indoor plants under ₹200\" or \"low light pet friendly\"."
        : "I couldn't find that in our catalog. Try a plant name such as \"malli\" or \"snake plant\", or a need such as \"flowering plants under ₹150\".",
      plants: [],
    };
  }

  const scored = plants.map((plant) => ({
    plant,
    score: nameTokens.reduce((n, t) => n + matchScore(plant, t), 0),
  }));
  const best = Math.max(0, ...scored.map((r) => r.score));
  let results = nameTokens.length
    ? scored.filter((r) => r.score > 0 && r.score >= best - 1).sort((a, b) => b.score - a.score).map((r) => r.plant)
    : plants;

  // A named plant wins over a loose category word such as "poo".
  if (category) {
    const inCategory = results.filter((p) => p.category === category);
    if (inCategory.length || !nameTokens.length) results = inCategory;
  }
  if (petSafe || lowLight || fullSun || lowWater) {
    const plantsOnly = results.filter((p) => !NON_PLANTS.includes(p.category));
    results = plantsOnly.filter(
      (p) =>
        (!petSafe || p.petFriendly) &&
        (!lowLight || /low|shade/i.test(p.sunlight)) &&
        (!fullSun || /full sun|bright sun|morning sun/i.test(p.sunlight)) &&
        (!lowWater || /once (a week|in \d+ days)/i.test(p.watering)),
    );
  }
  if (budget !== null) results = results.filter((p) => p.prices.Small <= budget);
  results = results.filter((p) => p.inStock);

  if (!results.length) {
    return {
      reply: "Nothing in stock matches all of that. Try a higher budget or fewer conditions.",
      plants: [],
    };
  }

  const shown = results.slice(0, MAX_CARDS);
  if (asksCare && nameTokens.length) {
    return { reply: careSummary(shown[0]), plants: shown.slice(0, 1) };
  }

  const conditions = [
    category,
    lowLight && "suits low light or shade",
    fullSun && "likes direct sun",
    lowWater && "needs water weekly or less",
    petSafe && "marked pet friendly",
    budget !== null && `Small size within ${formatPrice(budget)}`,
  ].filter(Boolean);
  const heading =
    results.length > shown.length
      ? `Found ${results.length} matches; here are ${shown.length}`
      : `Found ${results.length} ${results.length === 1 ? "match" : "matches"}`;

  return {
    reply: `${heading}${conditions.length ? ` (${conditions.join(", ")})` : ""}:\n${shown.map(describe).join("\n")}`,
    plants: shown,
  };
}
