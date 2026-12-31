import { type Flight, between, beyond, orbitTime } from "./rules.ts";
const PI = Math.PI;
const cut = between,
  mix = (a: number, b: number, t: number) => a + (b - a) * t,
  ease = (t: number) => 1 - (1 - cut(t)) ** 3;
function motion(g: Flight, t: number, reduce = false) {
  // 速度の積分を時刻から直接求める。溜めても背景は逆走しない。
  // 大気圏と各惑星を越えた分だけ巡航速度を上げ、停止位置でカメラを固定。
  const camera = beyond(g) ? t : Math.min(t, g.stop);
  let path = camera,
    cruise = 1,
    brake = 0,
    power = 0,
    lift = 0,
    side = 0,
    age = 10;
  if (!reduce)
    for (const [i, e] of g.impacts.entries()) {
      const dt = t - e.at;
      const elapsed = camera - e.at;
      if (dt < -e.hold) break;
      if (e.hold) {
        const p = cut(1 + elapsed / e.hold);
        path -= cruise * e.hold * 0.47 * (p - Math.sin(PI * p) / PI);
        if (dt < 0) {
          brake = 0.47 * (1 - Math.cos(PI * p));
          break;
        }
      }
      if (elapsed >= 0 && e.at >= orbitTime) {
        const increase = e.at === orbitTime ? 0.3 : 0.105;
        path += increase * elapsed;
        cruise += increase;
      }
      const f = cut(dt / e.span);
      path += 0.65 * e.span * e.force * ease(elapsed / e.span);
      if (f >= 1) continue;
      const fall = cut((f - 0.21) / 0.79);
      const response =
        e.force * ease(f / 0.25) * (1 - fall * fall * (3 - 2 * fall));
      lift = response;
      power = e.force * (1 - f * f) ** 2;
      side = lift * (i % 2 === 0 ? 1 : -1) * g.spin;
      age = dt;
    }
  return { path, camera, cruise, brake, power, lift, side, age };
}

type Motion = ReturnType<typeof motion>;

export { type Motion, PI, cut, ease, mix, motion };
