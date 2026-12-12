// Representative stock photography (Unsplash) until real product photos are
// stored in plants.image_url.
const url = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;

export const HERO_IMAGE = url("1772907952251-09e722aafa6a");

const BY_NAME: [RegExp, string[]][] = [
  [/snake plant|sansevieria/i, ["1563419837758-e48ef1b731dd"]],
  [/monstera/i, ["1762755647813-017e128a4ba0"]],
  [/\bzz plant/i, ["1614594895304-fe7116ac3b58"]],
  [/hibiscus/i, ["1567990989224-6441e1483ac8", "1622396727845-c15ef9ffb419", "1596985122625-faf96c53e0c6"]],
  [/jasmine|malli\b|mullai/i, ["1623171404570-1d196759fe20", "1781707538246-61b5e9e18642"]],
  [/\brose\b/i, ["1586082207282-3dcb61d25ebd", "1530906622963-8a60586a49c7", "1531874824027-2a0d33bd6338"]],
  [/marigold/i, ["1661142175513-a5f0871f1ad1", "1699764681875-dd04ce36b1c3", "1696324635500-10785ee184b5"]],
  [/cactus/i, ["1459411552884-841db9b3cc2a", "1509587584298-0f3b3a3a1797", "1509937528035-ad76254b0356"]],
];

const BY_CATEGORY: Record<string, string[]> = {
  "Indoor Plants": ["1614594895304-fe7116ac3b58", "1604762512526-b7ce049b5764", "1604762525953-2c80447cc4a6"],
  "Flowering Plants": ["1623171404570-1d196759fe20", "1596985122625-faf96c53e0c6", "1531874824027-2a0d33bd6338", "1622396727845-c15ef9ffb419"],
  "Succulents & Cacti": ["1509423350716-97f9360b4e09", "1459156212016-c812468e2115", "1509069575671-3df40ce5307c", "1623667596999-48a96b93c3e1"],
  "Fruit & Herbal": ["1533792344354-ed5e8fc12494", "1582012107971-5aae799a70f2", "1568484705538-f93c45da418e", "1619805640532-21cce5fe542b"],
  "Pots & Planters": ["1468531390554-9f62f9767a87", "1528789386055-75c4b717bad1", "1604264726154-26480e76f4e1", "1474444417714-f5d07c4d6a38"],
  "Soil & Care": ["1625246333195-78d9c38ad449", "1542601906990-b4d3fb778b09", "1763856957026-a74ab4f05891"],
};

export function placeholderImage(code: string, name: string, category: string) {
  const pool =
    (category !== "Pots & Planters" && category !== "Soil & Care"
      ? BY_NAME.find(([pattern]) => pattern.test(name))?.[1]
      : undefined) ??
    BY_CATEGORY[category] ??
    BY_CATEGORY["Indoor Plants"];
  const index = Number(code.replace(/\D/g, "")) || 0;
  return url(pool[index % pool.length]);
}

/** next/image can only optimise hosts listed in next.config.ts. */
export function isOptimizable(src: string) {
  return /^https:\/\/(images\.unsplash\.com|[^/]+\.supabase\.co\/storage\/v1\/object\/public)\//.test(src);
}
