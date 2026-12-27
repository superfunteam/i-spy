// Percent positions, relative width and tilt in the title composition.
const cast = [
  [0, 13, 26, 17, -6],
  [2, 84, 31, 16, 16],
  [3, 7, 59, 10, -20],
  [5, 19, 85, 14, 13],
  [1, 28, 9, 7.3, 14],
  [7, 73, 9, 7.6, -9],
  [6, 92, 61, 9.5, 18],
  [8, 77, 84, 16, -12],
];
const sparks = [
  [6, 9, 2.8, 0],
  [21, 41, 2.4, 9],
  [25, 67, 3, 0],
  [12, 75, 1.6, 9],
  [35, 88, 2.1, 4],
  [65, 16, 2.3, 8],
  [73, 46, 3.1, -8],
  [84, 66, 2, 8],
  [96, 37, 2.6, 3],
  [91, 88, 3.5, -10],
  [56, 94, 1.8, 3],
  [3, 37, 1.4, 9],
  [33, 21, 1.6, 6],
  [19, 11, 1.2, 3],
  [68, 72, 1.5, 8],
];
const bits = [
  [4, 20],
  [13, 47],
  [2, 80],
  [29, 51],
  [20, 59],
  [36, 6],
  [9, 94],
  [28, 93],
  [60, 6],
  [72, 25],
  [93, 20],
  [85, 52],
  [96, 75],
  [66, 84],
  [78, 58],
  [45, 91],
  [88, 95],
  [16, 6],
  [22, 73],
  [62, 91],
  [3, 68],
  [97, 47],
  [80, 14],
  [32, 76],
  [68, 38],
  [24, 26],
  [98, 94],
  [8, 40],
];
function place(x, y, size, a, i) {
  return (
    "left:" +
    x +
    "%;top:" +
    y +
    "%;--size:" +
    size +
    ";--angle:" +
    a +
    "deg;--delay:-" +
    i * 0.81 +
    "s"
  );
}
document.querySelector("#decor").innerHTML =
  '<div class="rays"></div><div class="dots"></div>' +
  cast
    .map(
      ([art, x, y, w, a], i) =>
        `<div class="actor a${art}" style="${place(x, y, w, a, i)}"><img alt="" src="${{ 0: "/spies/0", 2: "/spies/3", 5: "/spies/7", 6: "/spies/9", 8: "/spies/5" }[art] || "/art/" + art}.webp"></div>`,
    )
    .join("") +
  sparks
    .map(
      ([x, y, w, a], i) =>
        `<i class="spark" style="${place(x, y, w, a, i)}"></i>`,
    )
    .join("") +
  bits
    .map(
      ([x, y], i) =>
        `<i class="bit" style="${place(x, y, 1, (i * 49 + 30) % 170, i)};background:${["#fc357d", "#6145e8", "#10cabb", "#ff7743"][i % 4]}"></i>`,
    )
    .join("");
