import json

with open('scripts/live_clean_ai.js', encoding='utf-8') as f:
    code = f.read()

# 1. fallback: add Relevance: null after Priority: null, (single occurrence is the fallback block)
old_fallback = " Priority: null,\n  };"
new_fallback = " Priority: null,\n    Relevance: null,\n  };"
assert code.count(old_fallback) == 1, 'fallback anchor count=%d' % code.count(old_fallback)
code = code.replace(old_fallback, new_fallback)

# 2. clamp: after parsed.Priority line
old_clamp = "parsed.Priority = ['High', 'Medium', 'Low'].includes(parsed.Priority) ? parsed.Priority : null;\n"
new_clamp = old_clamp + "\nconst relevanceNum = Number(parsed.CareerRelevance);\nparsed.Relevance = Number.isFinite(relevanceNum) ? Math.max(0, Math.min(1, Math.round(relevanceNum * 100) / 100)) : null;\n"
assert code.count(old_clamp) == 1, 'clamp anchor not unique'
code = code.replace(old_clamp, new_clamp)

with open('scripts/new_clean_ai.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write(code)

print('new length:', len(code))
print('--- fallback region ---')
i = code.find('Relevance: null')
print(code[i - 120:i + 40])
print('--- clamp region ---')
j = code.find('relevanceNum')
print(code[j - 120:j + 220])
