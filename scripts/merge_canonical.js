const base = $('Parse Summary Fields (Regex)').item.json || {};
const text = $json.text;
if (!text || $json.error) return [{ json: base }];
const parsed = parseArticle(text, base);
return [{ json: parsed }];
