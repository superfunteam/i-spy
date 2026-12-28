import qr from "heroicons/24/outline/qr-code.svg?raw";
import tv from "heroicons/24/outline/tv.svg?raw";
import phone from "heroicons/24/outline/device-phone-mobile.svg?raw";
import audio from "heroicons/24/outline/speaker-wave.svg?raw";
import mute from "heroicons/24/outline/speaker-x-mark.svg?raw";
import full from "heroicons/24/outline/arrows-pointing-out.svg?raw";
import exit from "heroicons/24/outline/arrows-pointing-in.svg?raw";
import settings from "heroicons/24/outline/cog-6-tooth.svg?raw";
import help from "heroicons/24/outline/question-mark-circle.svg?raw";
import close from "heroicons/24/outline/x-mark.svg?raw";
import back from "heroicons/24/outline/arrow-left.svg?raw";
import pause from "heroicons/24/solid/pause.svg?raw";
import play from "heroicons/24/solid/play.svg?raw";
import target from "heroicons/24/outline/viewfinder-circle.svg?raw";
import trophy from "heroicons/24/solid/trophy.svg?raw";
import link from "heroicons/24/outline/link.svg?raw";
import user from "heroicons/24/solid/user.svg?raw";
import clock from "heroicons/24/outline/clock.svg?raw";
import check from "heroicons/24/solid/check-circle.svg?raw";
import smile from "heroicons/24/outline/face-smile.svg?raw";
import search from "heroicons/24/outline/magnifying-glass.svg?raw";
const shuffle = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2c5 0 9 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3.4M14 9.4C16 7 17 6 19 6h2m-3-3 3 3-3 3"/></svg>`;
import folder from "heroicons/24/solid/folder-open.svg?raw";
import fingerprint from "heroicons/24/outline/finger-print.svg?raw";
import verified from "heroicons/24/solid/check-badge.svg?raw";
import down from "heroicons/24/solid/chevron-down.svg?raw";
import share from "heroicons/24/solid/share.svg?raw";
const glyphs = {
  qr,
  share,
  folder,
  fingerprint,
  verified,
  down,
  smile,
  search,
  shuffle,
  tv,
  phone,
  audio,
  mute,
  full,
  exit,
  settings,
  help,
  close,
  back,
  pause,
  play,
  target,
  trophy,
  link,
  user,
  clock,
  check,
};
export const icon = (key) =>
  glyphs[key]
    .replace('stroke-width="1.5"', 'stroke-width="2.25"')
    .replace("<svg", '<svg aria-hidden="true"');
