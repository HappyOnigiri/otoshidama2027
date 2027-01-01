import { art, buffer, c, reduce } from "./paint.ts";
import { images } from "./media.ts";
import { makeWall, prepareRoof, splinteredWall } from "./house.ts";
import { makeWave, prepareCloud } from "./rush.ts";
import { prepareGhost } from "./scenes.ts";

// アニメーション中に圧縮画像の再デコードが起きないよう、描画用の画素を保持する。
async function loadPicture(url: string) {
  if (typeof createImageBitmap === "function") {
    try {
      const response = await fetch(url);
      if (!response.ok) throw Error("Image " + response.status);
      const data = await response.blob();
      return await createImageBitmap(data);
    } catch {
      // WebP の Blob に未対応のブラウザでは Canvas に展開しておく。
    }
  }
  const img = new Image();
  img.src = url;
  await img.decode();
  return buffer(img.width, img.height, () => c.drawImage(img, 0, 0));
}
async function preparePictures() {
  await Promise.all(
    Object.entries(images).map(async ([key, url]) => {
      art[key] = await loadPicture(url);
    }),
  );
  art.walls = [0, 1, 2].map(makeWall);
  art.torn = art.walls.map(splinteredWall);
  if (!reduce) {
    art.aurora = makeWave(true);
    art.vapor = makeWave(false);
  }
  prepareCloud(art["climb-cloud"]);
  prepareRoof(art.bghouse);
  prepareGhost(art.bgforever);
  releasePicture("bghouse");
  releasePicture("bgforever");
}
function releasePicture(key: string) {
  const image = art[key];
  if ("close" in image) image.close();
  delete art[key];
}

export { preparePictures, releasePicture };
