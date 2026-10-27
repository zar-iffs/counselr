/** Draw unique tips, exhausting unseen choices before recycling older ones. */
export function drawTips(pool, history = [], context = '', count = 3, random = Math.random) {
  const unique = [...new Map(pool.map(t => [t.id, t])).values()];
  const chosen = [];
  let seen = [...new Set(history.filter(id => unique.some(t => t.id === id)))];
  function take(candidates) {
    let available = candidates.filter(t => !chosen.some(c => c.id === t.id));
    if (!available.length) return;
    let fresh = available.filter(t => !seen.includes(t.id));
    if (!fresh.length) {
      // Recycle oldest eligible tips first rather than immediately repeating a card.
      const oldest = Math.min(...available.map(t => seen.indexOf(t.id)));
      fresh = available.filter(t => seen.indexOf(t.id) === oldest);
    }
    const next = fresh[Math.min(fresh.length - 1, Math.floor(random() * fresh.length))];
    chosen.push(next);
    seen = [...seen.filter(id => id !== next.id), next.id];
  }
  const related = context ? unique.filter(t => t.topics.includes(context)) : [];
  if (related.length && count > 0) take(related);
  if (related.length > 1 && chosen.length < count) take(related);
  while (chosen.length < Math.min(count, unique.length)) take(unique);
  return {tips: chosen, history: seen};
}
