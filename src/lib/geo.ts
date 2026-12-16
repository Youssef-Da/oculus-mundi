const RAD = Math.PI / 180;

/** Punto a `distancia` grados de arco desde (lon, lat) siguiendo el rumbo inicial `rumbo` (grados desde el norte). */
export function destino(lon: number, lat: number, rumbo: number, distancia: number): [number, number] {
  const f1 = lat * RAD;
  const l1 = lon * RAD;
  const r = rumbo * RAD;
  const d = distancia * RAD;
  const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(r));
  const l2 = l1 + Math.atan2(Math.sin(r) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2));
  return [((((l2 / RAD + 540) % 360) + 360) % 360) - 180, f2 / RAD];
}
