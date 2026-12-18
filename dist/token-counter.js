export function countTokens(text) {
    if (!text)
        return 0;
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (cleaned.length === 0)
        return 0;
    return Math.ceil(cleaned.length / 4);
}
export function countWords(text) {
    if (!text)
        return 0;
    const cleaned = text.trim();
    if (cleaned.length === 0)
        return 0;
    return cleaned.split(/\s+/).length;
}
export function estimateReadingTimeSeconds(tokenCount) {
    return Math.max(1, Math.round((tokenCount / 200) * 60));
}
//# sourceMappingURL=token-counter.js.map