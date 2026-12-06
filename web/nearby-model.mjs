import {plainName} from "./model.mjs?v=2";
const rad = (n) => (n * Math.PI) / 180;
export function kilometres(lat, lon, r) {
  const a =
    Math.sin(rad(r.latitude - lat) / 2) ** 2 +
    Math.cos(rad(lat)) *
      Math.cos(rad(r.latitude)) *
      Math.sin(rad(r.longitude - lon) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}
const fold = (s) =>
  String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function findNearby(
  rows,
  { lat, lon, radius, query = "", age = null, sort = "distance", labels = {} },
) {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  const out = [];
  for (const r of rows) {
    if (age !== null && (r.younger > age || r.older < age)) continue;
    const distance = kilometres(lat, lon, r);
    if (distance > radius) continue;
    if (terms.length) {
      const words = fold(
        [r.name, r.province, r.formation, ...r.fossils.map(([name]) => name+" "+plainName(name,labels))].join(
          " ",
        ),
      );
      if (!terms.every((t) => words.includes(t))) continue;
    }
    out.push({ r, distance });
  }
  return out.sort(
    (a, b) =>
      (sort === "oldest"
        ? b.r.older - a.r.older
        : sort === "youngest"
          ? a.r.younger - b.r.younger
          : 0) ||
      a.distance - b.distance ||
      a.r.id - b.r.id,
  );
}
