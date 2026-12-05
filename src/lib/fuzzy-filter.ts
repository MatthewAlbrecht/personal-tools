/**
 * Forgiving client-side filter for short lists (album pickers and the like).
 * Every word of the term must match one of the fields, in any order, as one
 * of these (best first): a whole word, a word's start, anywhere, the initials
 * of consecutive words ("tpab"), a word's start with one typo (two in long
 * words), or a word's letters in order from its start ("alvys" → Alvvays).
 * Accents, case and punctuation are ignored.
 */
export function fuzzyFilter<T>(
	items: readonly T[],
	term: string,
	fields: (item: T) => string[],
): T[] {
	if (normalize(term) === "") return [...items];
	const scored: Array<{ item: T; score: number; index: number }> = [];
	items.forEach((item, index) => {
		const score = fuzzyScore(term, fields(item));
		if (score !== null) scored.push({ item, score, index });
	});
	// Higher scores first; ties keep the original order.
	scored.sort((a, b) => b.score - a.score || a.index - b.index);
	return scored.map((s) => s.item);
}

/** How well `term` matches `fields` (higher is better), or null for no match. */
export function fuzzyScore(term: string, fields: string[]): number | null {
	const tokens = normalize(term).split(" ").filter(Boolean);
	if (tokens.length === 0) return 0;
	const text = normalize(fields.join(" "));
	const words = text.split(" ").filter(Boolean);
	const initials = words.map((w) => w[0]).join("");
	let total = 0;
	for (const token of tokens) {
		const score = tokenScore(token, text, words, initials);
		if (score === null) return null;
		total += score;
	}
	return total;
}

function tokenScore(
	token: string,
	text: string,
	words: string[],
	initials: string,
): number | null {
	if (words.includes(token)) return 4;
	if (words.some((w) => w.startsWith(token))) return 3;
	if (text.includes(token)) return 2;
	if (token.length >= 3 && initials.includes(token)) return 1.5;
	if (token.length >= 4) {
		const allowed = token.length >= 8 ? 2 : 1;
		if (words.some((w) => prefixWithin(token, w, allowed))) return 1;
	}
	if (token.length >= 3 && words.some((w) => inOrderFromStart(token, w))) {
		return 0.5;
	}
	return null;
}

function normalize(value: string): string {
	return value
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
}

/** Some start of `word` is within `allowed` edits of `token`. */
function prefixWithin(token: string, word: string, allowed: number): boolean {
	for (let len = token.length - allowed; len <= token.length + allowed; len++) {
		if (len < 1 || len > word.length) continue;
		if (editDistance(token, word.slice(0, len)) <= allowed) return true;
	}
	return false;
}

/** Optimal string alignment distance: insert, delete, substitute, swap. */
function editDistance(a: string, b: string): number {
	const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
		Array.from({ length: b.length + 1 }, (_, j) =>
			i === 0 ? j : j === 0 ? i : 0,
		),
	);
	for (let i = 1; i <= a.length; i++) {
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			const row = rows[i] as number[];
			const above = rows[i - 1] as number[];
			let best = Math.min(
				(above[j] as number) + 1,
				(row[j - 1] as number) + 1,
				(above[j - 1] as number) + cost,
			);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
				best = Math.min(best, ((rows[i - 2] as number[])[j - 2] as number) + 1);
			}
			row[j] = best;
		}
	}
	return (rows[a.length] as number[])[b.length] as number;
}

function inOrderFromStart(token: string, word: string): boolean {
	if (token[0] !== word[0]) return false;
	let i = 0;
	for (const ch of word) {
		if (ch === token[i]) i++;
		if (i === token.length) return true;
	}
	return false;
}
