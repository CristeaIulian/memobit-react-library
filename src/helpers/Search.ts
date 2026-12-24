const COMBINING_MARKS = /[̀-ͯ]/g;

// Lowercase + strip combining diacritics so "sma" matches "Smântână", "cafe" matches "café", etc.
export const foldDiacritics = (input: string): string => input.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase();

/**
 * Whether any of the texts holds the search as typed, ignoring case, diacritics and spaces around it, so "Creangă"
 * and "creanga" find each other. An empty search matches everything.
 */
export const matchesSearch = (search: string | null | undefined, ...texts: (string | null | undefined)[]): boolean => {
    const needle = foldDiacritics((search ?? '').trim());
    return !needle || texts.some(text => text && foldDiacritics(text).includes(needle));
};

const WORD_CHARACTER = /[\p{L}\p{N}]/u;

/**
 * How well folded text matches a folded needle, lower is better: 0 the whole text, 1 its start,
 * 2 the start of a later word, 3 anywhere else. Null when it does not match at all.
 */
export const getSearchMatchRank = (text: string, needle: string): number | null => {
    if (text === needle) return 0;
    let index = text.indexOf(needle);
    if (index === -1) return null;
    if (index === 0) return 1;
    while (index !== -1) {
        if (!WORD_CHARACTER.test(text.charAt(index - 1))) return 2;
        index = text.indexOf(needle, index + 1);
    }
    return 3;
};

// Subsequence fuzzy match, ignoring case and diacritics: characters must appear in order in the text, with up to 1 mismatch
// per 4 characters. Short queries (< 4 chars) require all characters to match to avoid false positives.
// e.g. "pigd" matches "pigafetta" (3/4 = 75% ≥ threshold).
export const fuzzyMatch = (text: string, query: string): boolean => {
    const foldedText = foldDiacritics(text);
    const foldedQuery = foldDiacritics(query);

    if (foldedText.includes(foldedQuery)) return true;

    const threshold = 1 - 1 / Math.max(foldedQuery.length, 4);
    let matched = 0;
    let ti = 0;

    for (let qi = 0; qi < foldedQuery.length; qi++) {
        while (ti < foldedText.length && foldedText[ti] !== foldedQuery[qi]) ti++;
        if (ti < foldedText.length) {
            matched++;
            ti++;
        }
    }

    return matched / foldedQuery.length >= threshold;
};
