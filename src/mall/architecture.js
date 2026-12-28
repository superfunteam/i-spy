// All measurements in 2200 x 1000 TV coordinates. The same plans drive the
// store illustrations, signs, walkable space and the moving staircase.
export const malls = {
  galleria: { left: 800, reverse: false, shops: [0, 1, 2, 3, 6, 7, 8, 9] },
  plaza: { left: 675, reverse: true, shops: [5, 4, 3, 0, 11, 10, 9, 8] },
  palms: { left: 925, reverse: false, shops: [2, 5, 1, 4, 8, 6, 10, 7] },
};
export const shopNames = [
  ["Eau de Nope", "#c32c6a"],
  ["Sole Survivors", "#1163aa"],
  ["RIP JEANS", "#322d75"],
  ["TOY TORNADO", "#be352e"],
  ["Toot Tunes", "#6d3aa1"],
  ["Fern & Fume", "#086849"],
  ["Taco ’Bout Gas", "#b3273e"],
  ["BRIE-ZY", "#714ead"],
  ["Bean There", "#b12a27"],
  ["Kale Yeah!", "#248254"],
  ["Burp Burger", "#ce4722"],
  ["HOT SLICE", "#167259"],
];
export const floorHeight = 508;
export const atriumWidth = 600;
export const stair = { x: 30, y: 353, dx: 30, dy: 27, count: 18 };

export function storefronts({ left, shops }) {
  return shops.map((shop, index) => {
    const right = index % 4 >= 2;
    const w = (right ? 2200 - left - atriumWidth : left) / 2;
    return {
      shop,
      w,
      x: (right ? left + atriumWidth : 0) + (index % 2) * w,
      y: index < 4 ? 0 : floorHeight,
    };
  });
}
