const TOKENS = ["LU", "MA", "MI", "JU", "VI", "SA", "DO"];
const MAP = { LU: 1, MA: 2, MI: 3, JU: 4, VI: 5, SA: 6, DO: 7 };

export function parseDayCode(raw) {
  if (!raw) return [];
  const s = String(raw).toUpperCase().trim();
  if (!s || s.includes("POR DEFINIR")) return [];
  const matches = s.match(/LU|MA|MI|JU|VI|SA|DO/g);
  if (!matches) return [];
  const days = [];
  for (const m of matches) {
    if (TOKENS.includes(m)) days.push(MAP[m]);
  }
  // unique, preserve order
  return [...new Set(days)];
}

export function dayName(d) {
  switch (d) {
    case 1: return "Lunes";
    case 2: return "Martes";
    case 3: return "Miércoles";
    case 4: return "Jueves";
    case 5: return "Viernes";
    case 6: return "Sábado";
    case 7: return "Domingo";
    default: return String(d);
  }
}
