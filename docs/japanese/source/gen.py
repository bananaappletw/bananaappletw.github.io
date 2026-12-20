import json,sys
S=sys.argv[1]
exec(open(f'{S}/themes.py').read())
size={'n5':84,'n4':132,'n3':182,'n2':197,'n1':253}
out=['/**',
' * Every JLPT grammar pattern, N5 to N1, grouped by function within each',
" * level, in the order the lessons teach them. The patterns are JLPT",
" * Sensei's lists (https://jlptsensei.com/jlpt-n5-grammar-list/ and the",
' * N4 to N1 pages, fetched 20 December 2026); the grouping is ours, so that',
' * patterns that mean nearly the same thing are learned side by side. The',
' * English glosses are short paraphrases, kept for reference; lessons',
' * explain each pattern in Chinese.',
' *',
' * tests/japanese.test.ts checks that each level teaches each of its',
' * patterns exactly once.',
' */',
'export type Pattern = { pattern: string; en: string };',
'export type Theme = { theme: string; patterns: Pattern[] };',
'export type Level = "n5" | "n4" | "n3" | "n2" | "n1";','',
'export const GRAMMAR: Record<Level, Theme[]> = {']
for lvl in ['n5','n4','n3','n2','n1']:
    L=[l for l in open(f'{S}/g-{lvl}.txt') if l.strip() and l[0].isdigit()]
    G={int(l.split('.')[0]):tuple(x.strip() for x in l.split('. ',1)[1].rsplit(' — ',1)) for l in L}
    seen=[n for _,ns in T[lvl] for n in ns]
    assert sorted(seen)==list(range(1,size[lvl]+1)), lvl
    out.append(f'  {lvl}: [')
    for name,ns in T[lvl]:
        out.append(f'    {{\n      theme: {json.dumps(name,ensure_ascii=False)},\n      patterns: [')
        for n in ns:
            p,e=G[n]
            out.append(f'        {{ pattern: {json.dumps(p,ensure_ascii=False)}, en: {json.dumps(e,ensure_ascii=False)} }},')
        out.append('      ],\n    },')
    out.append('  ],')
out.append('};')
open('src/data/japanese/grammar.ts','w').write('\n'.join(out)+'\n')
print('ok')
