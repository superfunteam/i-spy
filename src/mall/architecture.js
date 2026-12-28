// All measurements in 2200 x 1000 TV coordinates. The same plans drive the
// store illustrations, signs, walkable space and the moving staircase.
export const malls = {
  galleria: {
    skylight: 0,
    left: 800,
    reverse: false,
    shops: [0, 1, 2, 3, 6, 7, 8, 9],
  },
  plaza: {
    skylight: 1,
    left: 675,
    reverse: true,
    shops: [5, 4, 3, 0, 11, 10, 9, 8],
  },
  palms: {
    skylight: 2,
    left: 925,
    reverse: false,
    shops: [2, 5, 1, 4, 8, 6, 10, 7],
  },
};
// Shops 0–5 are on shops.png, 6–11 on court.png, in reading order.
export const shopHeight = 150;
export const galleryEdge = 447;
export const floorHeight = 508;
export const atriumWidth = 600;
export const stair = { x: 30, y: 410, dx: 30, dy: 26, count: 18 };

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
