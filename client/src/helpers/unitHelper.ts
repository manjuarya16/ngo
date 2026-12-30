import type { StockUnit } from "@/interface/stockInterface";

export const detectInputType = (
  categoryName: string,
  itemName: string,
): "Quantity" | "Amount" | "Number" => {
  const catLower = (categoryName || "").toLowerCase();
  const itemLower = (itemName || "").toLowerCase();

  // Financial Category / Subtype
  if (
    catLower.includes("financial") ||
    itemLower.includes("assistance") ||
    itemLower.includes("scholarship") ||
    itemLower.includes("pension") ||
    itemLower.includes("grant") ||
    itemLower.includes("sponsorship") ||
    itemLower.includes("fund") ||
    itemLower.includes("fee")
  ) {
    return "Amount";
  }

  // Service Category / Subtype
  if (
    catLower.includes("service") ||
    catLower.includes("healthcare") ||
    catLower.includes("livelihood") ||
    itemLower.includes("checkup") ||
    itemLower.includes("training") ||
    itemLower.includes("session") ||
    itemLower.includes("counseling") ||
    itemLower.includes("therapy") ||
    itemLower.includes("surgery") ||
    itemLower.includes("consultation") ||
    itemLower.includes("camp") ||
    itemLower.includes("class") ||
    itemLower.includes("course") ||
    itemLower.includes("development")
  ) {
    const physicalKeywords = [
      "kit",
      "sheet",
      "bag",
      "cement",
      "brick",
      "material",
      "net",
      "filter",
      "soap",
      "stick",
      "wheelchair",
      "diaper",
      "crutch",
      "aid",
      "limb",
      "braille",
      "packet",
      "bottle",
      "blanket",
      "clothes",
      "medicine",
      "tablet",
      "capsule",
      "pill",
    ];
    const isPhysical = physicalKeywords.some((kw) => itemLower.includes(kw));
    if (!isPhysical) {
      return "Number";
    }
  }

  return "Quantity";
};

export const detectUnit = (categoryName: string, itemName: string): StockUnit => {
  const catLower = (categoryName || "").toLowerCase();
  const itemLower = (itemName || "").toLowerCase();

  // Financial
  if (
    catLower.includes("financial") ||
    itemLower.includes("assistance") ||
    itemLower.includes("scholarship") ||
    itemLower.includes("pension") ||
    itemLower.includes("grant") ||
    itemLower.includes("sponsorship") ||
    itemLower.includes("fund") ||
    itemLower.includes("fee")
  ) {
    return "INR" as StockUnit;
  }

  // Service
  if (
    catLower.includes("service") ||
    catLower.includes("healthcare") ||
    catLower.includes("livelihood") ||
    itemLower.includes("checkup") ||
    itemLower.includes("training") ||
    itemLower.includes("session") ||
    itemLower.includes("counseling") ||
    itemLower.includes("therapy") ||
    itemLower.includes("surgery") ||
    itemLower.includes("consultation") ||
    itemLower.includes("camp") ||
    itemLower.includes("class") ||
    itemLower.includes("course") ||
    itemLower.includes("development")
  ) {
    const physicalKeywords = [
      "kit",
      "sheet",
      "bag",
      "cement",
      "brick",
      "material",
      "net",
      "filter",
      "soap",
      "stick",
      "wheelchair",
      "diaper",
      "crutch",
      "aid",
      "limb",
      "braille",
      "packet",
      "bottle",
      "blanket",
      "clothes",
      "medicine",
      "tablet",
      "capsule",
      "pill",
    ];
    const isPhysical = physicalKeywords.some((kw) => itemLower.includes(kw));
    if (!isPhysical) {
      return "Session" as StockUnit;
    }
  }

  // Volume
  if (
    itemLower.includes("oil") ||
    itemLower.includes("milk") ||
    itemLower.includes("water") ||
    itemLower.includes("liquid")
  ) {
    if (itemLower.includes("powder")) return "Kg";
    return "Litre";
  }

  // Weight
  if (
    itemLower.includes("rice") ||
    itemLower.includes("wheat") ||
    itemLower.includes("atta") ||
    itemLower.includes("flour") ||
    itemLower.includes("dal") ||
    itemLower.includes("pulses") ||
    itemLower.includes("sugar") ||
    itemLower.includes("salt") ||
    itemLower.includes("grain")
  ) {
    return "Kg";
  }

  // Packaging
  if (itemLower.includes("cement")) return "Bag";
  if (
    itemLower.includes("diaper") ||
    itemLower.includes("kit") ||
    itemLower.includes("pack") ||
    itemLower.includes("packet")
  ) {
    return "Packet";
  }

  if (itemLower.includes("box")) return "Box";
  if (itemLower.includes("bottle") || itemLower.includes("syrup"))
    return "Bottle";

  // Medical -> Map to Packet, Bottle, Box, or Piece depending on name
  if (
    itemLower.includes("tablet") ||
    itemLower.includes("pill") ||
    itemLower.includes("strip") ||
    itemLower.includes("vial") ||
    itemLower.includes("vaccine") ||
    catLower.includes("health") ||
    catLower.includes("medicine")
  ) {
    if (itemLower.includes("bottle") || itemLower.includes("syrup"))
      return "Bottle";
    if (itemLower.includes("box")) return "Box";
    return "Packet";
  }

  // Clothing / Footwear -> Pair
  if (
    itemLower.includes("shoes") ||
    itemLower.includes("slippers") ||
    itemLower.includes("socks")
  ) {
    return "Pair";
  }

  // Others/Defaults
  if (catLower.includes("food")) return "Kg";

  return "Piece";
};
