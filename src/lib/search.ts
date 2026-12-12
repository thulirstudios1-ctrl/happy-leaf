import type { Plant } from "./types";

type Searchable = Pick<Plant, "code" | "name" | "tamilName">;

// Tanglish spellings mapped to the words used in the catalog's English names.
const SYNONYMS: [string[], string[]][] = [
  [["malli", "malligai", "malligai", "mallipoo", "jasmine"], ["malli", "jasmine", "mullai", "pavazhamalli"]],
  [["sembaruthi", "semparuthi", "chemparuthi"], ["hibiscus", "sembaruthi"]],
  [["roja", "rosa"], ["rose"]],
  [["sevvanthi", "sevanthi"], ["sevvanthi", "chrysanthemum"]],
  [["samandhi", "samanthi"], ["samandhi", "sevvanthi"]],
  [["sendumalli", "chendumalli"], ["marigold"]],
  [["thulasi", "tulasi", "thulsi", "tulsi"], ["tulsi", "basil"]],
  [["karuveppilai", "kariveppilai", "karivepilai", "karuvepillai", "karuvepilai", "karuvepillai"], ["curry"]],
  [["pudhina", "pudina"], ["pudina", "mint"]],
  [["vetrilai", "vethalai", "vetrila"], ["betel"]],
  [["kathalai", "katrazhai", "katralai", "kattralai", "sothu"], ["aloe"]],
  [["elumichai", "elumicham"], ["lemon"]],
  [["koyya", "koiyya"], ["guava"]],
  [["mathulai", "maadhulai", "madhulai"], ["pomegranate"]],
  [["maa", "maanga", "manga", "mamaram"], ["mango"]],
  [["nellikai", "nellikkai", "nelli"], ["amla", "nellikkai"]],
  [["thennai", "thengai"], ["coconut"]],
  [["pappali", "papali"], ["papaya"]],
  [["athi", "anjeer"], ["fig", "anjeer"]],
  [["naaval", "naval"], ["jamun", "naval"]],
  [["seethapazham", "seetha"], ["custard", "seethapazham"]],
  [["kanagambaram", "kanakambaram"], ["kanakambaram"]],
  [["nanthiyavattai", "nandiyavattai"], ["nandiyavattai"]],
  [["idli", "idly"], ["ixora"]],
  [["kagithapoo", "kagitha"], ["bougainvillea"]],
  [["vallarai"], ["brahmi", "vallarai"]],
  [["adathoda", "adathodai"], ["aadathodai"]],
  [["omavalli", "karpooravalli"], ["karpooravalli"]],
  [["moongil"], ["bamboo"]],
  [["pambu"], ["snake", "sansevieria"]],
  [["thotti"], ["pot", "planter"]],
  [["uram"], ["vermicompost", "fertilizer", "compost", "neem", "tonic"]],
  [["mann"], ["soil", "mix", "cocopeat"]],
];

export const isTamil = (text: string) => /[஀-௿]/.test(text);

export function tokenize(text: string): string[] {
  return text
    .normalize("NFC")
    .toLowerCase()
    .split(/[^a-z0-9஀-௿]+/)
    .filter(Boolean);
}

/** The catalog words a typed token may stand for, including partial spellings. */
export function expand(token: string): string[] {
  const terms = new Set([token]);
  for (const [spellings, words] of SYNONYMS) {
    if (spellings.some((s) => s === token || (token.length >= 3 && s.startsWith(token)))) {
      words.forEach((w) => terms.add(w));
    }
  }
  return [...terms];
}

/** 3 = whole word, 2 = start of a word, 1 = inside a word, 0 = no match. */
export function matchScore(plant: Searchable, token: string): number {
  if (isTamil(token)) return plant.tamilName.normalize("NFC").includes(token) ? 2 : 0;
  const words = tokenize(plant.name);
  let best = plant.code.toLowerCase() === token ? 3 : 0;
  for (const term of expand(token)) {
    if (words.includes(term)) return 3;
    if (words.some((w) => w.startsWith(term))) best = Math.max(best, 2);
    else if (term.length >= 4 && words.some((w) => w.includes(term))) best = Math.max(best, 1);
  }
  return best;
}

/** Every typed word must match; best matches first. */
export function searchPlants<T extends Searchable>(plants: T[], query: string): T[] {
  let tokens = tokenize(query);
  if (tokens.length > 1) tokens = tokens.filter((t) => !["plant", "plants", "chedi", "செடி"].includes(t));
  if (!tokens.length) return [];
  return plants
    .map((plant) => {
      const scores = tokens.map((t) => matchScore(plant, t));
      return { plant, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 0) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.plant);
}
