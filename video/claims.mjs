// Claim ledger: setiap angka dan kutipan langsung di narasi harus tercatat
// sebagai klaim dengan URL bukti sebelum render.

const quoteSpans = /["“”]([^"“”]{3,})["“”]/g;
// Angka termasuk desimal/ribuan Indonesia (1.200, 3,5) dan persen.
const numberPattern = /\d+(?:[.,:]\d+)*/g;

export const clean = text => text.toLowerCase().normalize('NFKC').replace(/[“”"']/g, '').replace(/\s+/g, ' ').trim();

export function numbers(text) {
  return [...new Set(text.match(numberPattern) ?? [])];
}

export function quotes(text) {
  return [...text.matchAll(quoteSpans)].map(m => m[1].trim());
}

function hasNumber(claims, value) {
  const re = new RegExp(`(?<![\\d.,:])${value.replace(/[.]/g, '\\.')}(?![\\d]|[.,:]\\d)`);
  return claims.some(c => re.test(c.text));
}

// Nama diri: kata berhuruf kapital yang bukan awal kalimat. Hanya peringatan
// karena heuristik ini tidak sempurna.
function names(text) {
  const result = new Set();
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    const words = sentence.split(/\s+/).slice(1);
    for (const word of words) {
      const bare = word.replace(/^[("“]+|[),.;:!?"”]+$/g, '');
      if (/^\p{Lu}[\p{L}'-]{2,}$/u.test(bare)) result.add(bare);
    }
  }
  return [...result];
}

export function checkClaims(manifest) {
  const claims = manifest.claims ?? [];
  const issues = [], warnings = [];
  const evidence = claims.map(c => clean(c.text)).join(' \n ');
  claims.forEach((claim, i) => {
    if (!claim.sources?.length) issues.push(`klaim ${i + 1}: perlu URL bukti`);
    else if (claim.sources.length < 2) warnings.push(`klaim ${i + 1}: baru satu sumber, atribusikan dalam narasi`);
  });
  for (const [i, scene] of (manifest.scenes ?? []).entries()) {
    const n = i + 1;
    const narration = scene.narration ?? '';
    const missing = numbers(narration).filter(value => !hasNumber(claims, value));
    if (missing.length) issues.push(`${n}: angka belum ada di claim ledger: ${missing.join(', ')}`);
    for (const quote of quotes(narration)) {
      if (!evidence.includes(clean(quote))) issues.push(`${n}: kutipan belum ada di claim ledger: "${quote.slice(0, 60)}"`);
    }
    const speaker = scene.speaker?.name;
    if (speaker && !evidence.includes(clean(speaker))) warnings.push(`${n}: nama narasumber "${speaker}" belum tercatat di klaim`);
    const unknown = names(narration).filter(name => !evidence.includes(clean(name)) && !clean(scene.title ?? '').includes(clean(name)));
    if (unknown.length) warnings.push(`${n}: nama belum tercatat di klaim: ${unknown.slice(0, 6).join(', ')}`);
  }
  return {issues, warnings};
}

export function ledgerMarkdown(claims = []) {
  if (!claims.length) return '';
  return `\n## Klaim dan bukti\n\n${claims.map((c, i) => `${i + 1}. ${c.text}${c.checkedWib ? ` · dicek ${c.checkedWib}` : ''}\n${c.sources.map(u => `   - ${u}`).join('\n')}`).join('\n')}\n`;
}
