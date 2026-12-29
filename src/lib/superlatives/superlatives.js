// Shared logic for /superlatives and /admin#superlatives. No DOM, no network.
// Tests: node src/lib/superlatives/test/superlatives.test.mjs

/** Lower case, no accents: "Quiñones" is found by typing "quinones". */
export function fold(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

/** People whose name has a word starting with every word typed. */
export function findPeople(people, query) {
  const wanted = fold(query).split(/\s+/).filter(Boolean);
  if (!wanted.length) return people;
  return people.filter((person) => {
    const words = fold(person.name).split(/[\s-]+/);
    return wanted.every((part) => words.some((word) => word.startsWith(part)));
  });
}

/** The next key with no pick, looking after `from` first and then from the top. */
export function nextOpenKey(keys, picks, from = null) {
  const start = keys.indexOf(from) + 1;
  const order = [...keys.slice(start), ...keys.slice(0, start)];
  return order.find((key) => key !== from && !picks[key]) ?? null;
}

/** Keep only picks for superlatives and people that still exist. */
export function cleanPicks(picks, keys, people) {
  const ids = new Set(people.map((person) => person.id));
  const out = {};
  for (const key of keys) {
    if (picks && ids.has(picks[key])) out[key] = picks[key];
  }
  return out;
}

/** 64 hex characters. Only its hash reaches the database. */
export function newToken(source = globalThis.crypto) {
  return [...source.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Per superlative: everyone picked, most votes first, and who leads. More than
 * one leader is a tie, for the team to settle.
 */
export function tally(items, totals) {
  return items.map((item) => {
    const names = (totals || [])
      .filter((row) => row.superlative === item.key)
      .map(({ name, count }) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const top = names[0]?.count ?? 0;
    return {
      ...item,
      leaders: names.filter((row) => row.count === top),
      others: names.filter((row) => row.count < top),
      votes: names.reduce((sum, row) => sum + row.count, 0),
    };
  });
}

export function votesText(count) {
  return `${count} ${count === 1 ? "vote" : "votes"}`;
}

/** Plain text for a message or a script for the day. */
export function resultsText(rows) {
  return rows
    .map((row) => {
      const title = `${row.lead} ${row.text}`;
      if (!row.leaders.length) return `${title}: no votes yet`;
      const names = row.leaders.map((person) => person.name).join(" and ");
      const tie = row.leaders.length > 1 ? "tie, " : "";
      const each = row.leaders.length > 1 ? " each" : "";
      return `${title}: ${names} (${tie}${votesText(row.leaders[0].count)}${each})`;
    })
    .join("\n");
}
