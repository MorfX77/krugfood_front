export function parseExcludedIngredients(value: unknown): number[] {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        let trimmed = value.trim();
        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) return parsed;
            } catch (e) {
                const match = trimmed.match(/\[(.*?)\]/);
                if (match) {
                    const inner = match[1];
                    const items = inner.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
                    return items;
                }
            }
        }
    }
    return [];
}