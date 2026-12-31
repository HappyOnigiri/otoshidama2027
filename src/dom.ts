import { $ } from "./paint.ts";
const game = $("screen"),
  canvas = $("field"),
  storage = "mel-ottobi-27.1";
const pref = { best: 0, mute: false };

export { canvas, game, pref, storage };
