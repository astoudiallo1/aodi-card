/** Graphiques SVG sans dependance, alimentes par les donnees reelles du dashboard admin. */

export type MonthPoint = { label: string; profiles: number; orders: number };

export function ActivityChart({ data }: { data: MonthPoint[] }) {
  const width = 640;
  const height = 220;
  const left = 34;
  const right = 14;
  const top = 12;
  const bottom = 26;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const rawMax = Math.max(1, ...data.flatMap((point) => [point.profiles, point.orders]));
  const max = Math.max(4, Math.ceil(rawMax / 4) * 4);
  const x = (index: number) => left + (data.length === 1 ? plotW / 2 : (plotW * index) / (data.length - 1));
  const y = (value: number) => top + plotH * (1 - value / max);

  const line = (key: "profiles" | "orders") =>
    data.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(point[key]).toFixed(1)}`).join(" ");
  const area = `${line("profiles")} L${x(data.length - 1).toFixed(1)},${top + plotH} L${x(0).toFixed(1)},${top + plotH} Z`;
  const ticks = [0, 1, 2, 3, 4].map((step) => Math.round((max * step) / 4));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Profils crees et commandes par mois sur les 6 derniers mois">
      <defs>
        <linearGradient id="adAreaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#008c80" stopOpacity="0.22" />
          <stop offset="1" stopColor="#008c80" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="#e9edf2" />
          <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#8492a3">{tick}</text>
        </g>
      ))}
      <path d={area} fill="url(#adAreaFill)" />
      <path d={line("orders")} fill="none" stroke="#a8b8c9" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
      <path d={line("profiles")} fill="none" stroke="#008c80" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((point, index) => (
        <g key={point.label}>
          <circle cx={x(index)} cy={y(point.profiles)} r="3.6" fill="#008c80" />
          <text x={x(index)} y={height - 7} textAnchor="middle" fontSize="11" fill="#8190a1">{point.label}</text>
          <title>{`${point.label} : ${point.profiles} profil(s), ${point.orders} commande(s)`}</title>
        </g>
      ))}
    </svg>
  );
}

export type DonutSlice = { label: string; value: number; color: string };

export function conicGradient(slices: DonutSlice[]) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (total === 0) return "#edf0f4";
  let cursor = 0;
  const stops = slices
    .filter((slice) => slice.value > 0)
    .map((slice) => {
      const start = cursor;
      cursor += (slice.value / total) * 100;
      return `${slice.color} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
    });
  return `conic-gradient(${stops.join(", ")})`;
}
