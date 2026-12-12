export const CATEGORIES = [
  "Indoor Plants",
  "Flowering Plants",
  "Succulents & Cacti",
  "Fruit & Herbal",
  "Pots & Planters",
  "Soil & Care",
] as const;

export const SIZES = ["Small", "Medium", "Large"] as const;
export type Size = (typeof SIZES)[number];

export type Plant = {
  code: string;
  name: string;
  tamilName: string;
  category: string;
  prices: Record<Size, number>;
  sunlight: string;
  watering: string;
  petFriendly: boolean;
  stockQty: number;
  inStock: boolean;
  careTip: string;
  image: string;
};

/** The columns of the `plants` table that the catalog supplies. */
export type PlantRow = {
  plant_code: string;
  name: string;
  tamil_name: string;
  category: string;
  price_small: number;
  price_medium: number;
  price_large: number;
  sunlight: string;
  watering: string;
  pet_friendly: boolean;
  stock_qty: number;
  in_stock: boolean;
  care_tip: string;
  image_url?: string | null;
};
