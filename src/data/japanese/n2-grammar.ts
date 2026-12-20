/**
 * The order the N2 grammar is taught in: one entry per teaching day,
 * days 1 to 156. The 197 patterns are JLPT Sensei's N2 list
 * (https://jlptsensei.com/jlpt-n2-grammar-list/), regrouped by function
 * so that patterns that mean nearly the same thing are learned side by
 * side. The English glosses are short paraphrases, kept for reference;
 * lessons explain each pattern in Chinese.
 *
 * Generated once and edited by hand since; tests/japanese.test.ts checks
 * that every pattern appears exactly once and that each written lesson
 * teaches what its day lists here.
 */
export type Pattern = { pattern: string; en: string };
export type GrammarDay = { theme: string; grammar: Pattern[] };

export const N2_GRAMMAR_DAYS: GrammarDay[] = [
  {
    theme: "原因・理由",
    grammar: [{ pattern: "ばかりに", en: "simply because (negative result)" }],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "だけに", en: "precisely because" }],
  },
  {
    theme: "原因・理由",
    grammar: [
      { pattern: "からこそ", en: "precisely because" },
      { pattern: "からには", en: "now that; since" },
    ],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "以上は（いじょうは）", en: "since; because" }],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "上は（うえは）", en: "now that; as long as" }],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "ことだから", en: "because; since" }],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "ものだから", en: "so; the reason for" }],
  },
  {
    theme: "原因・理由",
    grammar: [
      { pattern: "もの / もん", en: "because (excuse or dissatisfaction)" },
      { pattern: "せいか", en: "perhaps because" },
    ],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "てこそ", en: "precisely because" }],
  },
  {
    theme: "原因・理由",
    grammar: [{ pattern: "だって", en: "because; but; even" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "ものの", en: "but; although" }],
  },
  { theme: "逆接・讓步", grammar: [{ pattern: "つつ", en: "while; despite" }] },
  {
    theme: "逆接・讓步",
    grammar: [
      { pattern: "くせして", en: "although; even though" },
      { pattern: "それなのに", en: "and yet" },
    ],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "にも関わらず", en: "despite" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [
      { pattern: "一方で（いっぽうで）", en: "on the one hand; although" },
    ],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "反面（はんめん）", en: "while; on the other hand" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [
      { pattern: "とも", en: "even if; no matter" },
      { pattern: "としても", en: "even if; assuming" },
    ],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "にせよ / にしろ", en: "even if; whether" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "にしろ～にしろ", en: "whether... or" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "にしても～にしても", en: "regardless of whether" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [
      { pattern: "てでも", en: "even if I have to" },
      { pattern: "てまで", en: "even to the point of" },
    ],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "もっとも", en: "but then; although" }],
  },
  {
    theme: "逆接・讓步",
    grammar: [{ pattern: "それにしても", en: "even so" }],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "ものなら", en: "if one could" }],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "ないことには～ない", en: "unless you" }],
  },
  {
    theme: "條件・假定",
    grammar: [
      { pattern: "ようでは", en: "if (bad result)" },
      { pattern: "ては / では", en: "whenever; if" },
    ],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "ていては", en: "if one keeps doing" }],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "限り（かぎり）", en: "as long as" }],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "次第（しだい）", en: "as soon as; depending on" }],
  },
  {
    theme: "條件・假定",
    grammar: [
      { pattern: "次第で（しだいで）", en: "depending on" },
      { pattern: "に応じて", en: "depending on" },
    ],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "それなら", en: "if that's the case" }],
  },
  {
    theme: "條件・假定",
    grammar: [{ pattern: "そうすると", en: "having done that" }],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "にあたって", en: "at the time of" }],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "に際して", en: "on the occasion of" }],
  },
  {
    theme: "時間・時點",
    grammar: [
      { pattern: "に先立ち", en: "before; prior to" },
      { pattern: "て以来（ていらい）", en: "since" },
    ],
  },
  {
    theme: "時間・時點",
    grammar: [
      {
        pattern: "かと思ったら（かとおもったら）",
        en: "just when; no sooner than",
      },
    ],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "か～ないかのうちに", en: "just as; right after" }],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "と同時に", en: "at the same time as" }],
  },
  {
    theme: "時間・時點",
    grammar: [
      { pattern: "ところだった", en: "was just about to" },
      { pattern: "ところに", en: "just as" },
    ],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "中を / 中では", en: "in; during" }],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "にわたって", en: "throughout" }],
  },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "につけ", en: "every time; whenever" }],
  },
  {
    theme: "時間・時點",
    grammar: [
      { pattern: "末に（すえに）", en: "finally; after" },
      { pattern: "あげく", en: "to end up; in the end" },
    ],
  },
  { theme: "時間・時點", grammar: [{ pattern: "とっくに", en: "long ago" }] },
  {
    theme: "時間・時點",
    grammar: [{ pattern: "やがて", en: "before long; soon" }],
  },
  {
    theme: "變化・進行",
    grammar: [{ pattern: "ばかりだ", en: "keep on (in a negative direction)" }],
  },
  {
    theme: "變化・進行",
    grammar: [
      { pattern: "つつある", en: "in the process of" },
      { pattern: "に伴って", en: "as; along with" },
    ],
  },
  {
    theme: "變化・進行",
    grammar: [{ pattern: "次第に（しだいに）", en: "gradually" }],
  },
  {
    theme: "變化・進行",
    grammar: [{ pattern: "抜く", en: "completely; to the end" }],
  },
  {
    theme: "變化・進行",
    grammar: [{ pattern: "一気に（いっきに）", en: "all at once; in one go" }],
  },
  {
    theme: "變化・進行",
    grammar: [
      { pattern: "いよいよ", en: "at last; finally" },
      { pattern: "いきなり", en: "suddenly" },
    ],
  },
  {
    theme: "變化・進行",
    grammar: [{ pattern: "直ちに（ただちに）", en: "at once" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "に限らず", en: "not just; not only" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [
      { pattern: "に限る", en: "is best" },
      { pattern: "に限って", en: "only; in particular" },
    ],
  },
  { theme: "範圍・限定・附加", grammar: [{ pattern: "のみ", en: "only" }] },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "のみならず", en: "not only" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "ばかりか", en: "not only... but also" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [
      { pattern: "はもとより", en: "also; let alone" },
      { pattern: "に加えて", en: "in addition" },
    ],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "おまけに", en: "on top of that" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "しかも", en: "moreover" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [
      { pattern: "その上（そのうえ）", en: "besides" },
      { pattern: "以外（いがい）", en: "except; apart from" },
    ],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "を除いて", en: "except" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "抜きにして / 抜きで", en: "without" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "なお", en: "still; yet; in addition" }],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [
      { pattern: "及び（および）", en: "and; as well as" },
      { pattern: "あるいは", en: "or; maybe" },
    ],
  },
  {
    theme: "範圍・限定・附加",
    grammar: [{ pattern: "ばかり", en: "about; approximately" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "に基づいて", en: "based on" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "をもとに", en: "based on" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [
      { pattern: "に沿って", en: "along with" },
      { pattern: "をめぐって", en: "concerning" },
    ],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "に関わる", en: "relating to" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "の下で", en: "under; with" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [
      { pattern: "の上では", en: "according to" },
      { pattern: "上（じょう）", en: "from the standpoint of" },
    ],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "に応えて", en: "in response to" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "に向かって", en: "toward" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "を契機に", en: "as a chance to" }],
  },
  {
    theme: "基準・關係・對象",
    grammar: [
      {
        pattern: "がきっかけで / をきっかけに",
        en: "as a start; as a result of",
      },
    ],
  },
  {
    theme: "基準・關係・對象",
    grammar: [
      { pattern: "にて", en: "in; at; by (formal)" },
      { pattern: "より [2]", en: "from (time, place, person)" },
    ],
  },
  {
    theme: "基準・關係・對象",
    grammar: [{ pattern: "につき", en: "due to; per" }],
  },
  {
    theme: "立場・觀點",
    grammar: [
      { pattern: "から言うと（からいうと）", en: "from the point of view of" },
    ],
  },
  {
    theme: "立場・觀點",
    grammar: [
      { pattern: "から見ると（からみると）", en: "judging from" },
      { pattern: "からすると / からすれば", en: "judging from; considering" },
    ],
  },
  {
    theme: "立場・觀點",
    grammar: [{ pattern: "からして", en: "judging from; even" }],
  },
  {
    theme: "立場・觀點",
    grammar: [{ pattern: "にしたら / にすれば", en: "from one's perspective" }],
  },
  {
    theme: "立場・觀點",
    grammar: [{ pattern: "ところを見ると", en: "judging from" }],
  },
  {
    theme: "立場・觀點",
    grammar: [
      { pattern: "といった", en: "like; such as" },
      { pattern: "というふうに", en: "in such a way that" },
    ],
  },
  {
    theme: "立場・觀點",
    grammar: [{ pattern: "ふうに", en: "in this way; how" }],
  },
  {
    theme: "不問・無關",
    grammar: [{ pattern: "を問わず", en: "regardless of" }],
  },
  {
    theme: "不問・無關",
    grammar: [{ pattern: "に関わらず", en: "despite; regardless of" }],
  },
  {
    theme: "不問・無關",
    grammar: [
      { pattern: "もかまわず", en: "without caring" },
      { pattern: "はともかく", en: "anyhow; whether or not" },
    ],
  },
  {
    theme: "不問・無關",
    grammar: [{ pattern: "ことなく", en: "without doing it even once" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "に決まっている", en: "certainly; must be" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "に相違ない", en: "without a doubt" },
      { pattern: "にほかならない", en: "nothing but" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "に過ぎない", en: "no more than" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "でしかない", en: "merely; nothing but" },
      { pattern: "恐れがある", en: "liable to" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "かねない", en: "might do something" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "かねる / かねます", en: "unable to do" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "得ない（えない）", en: "unable to; cannot" },
      { pattern: "得る（える / うる）", en: "can; able to" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "からといって", en: "just because" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "ことにはならない", en: "just because doesn't mean" },
      { pattern: "というものではない", en: "no guarantee that" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "というものだ", en: "something like" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "と考えられる", en: "can be thought that" },
      { pattern: "恐らく（おそらく）", en: "probably" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "どうやら", en: "apparently; somehow" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "果たして（はたして）", en: "sure enough; really" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "かのように", en: "as if" },
      { pattern: "げ", en: "looks like; seems like" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "っこない", en: "no chance of" }],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [
      { pattern: "まい", en: "will not; must not" },
      { pattern: "ようか～まいか", en: "whether or not" },
    ],
  },
  {
    theme: "斷定・推測・可能",
    grammar: [{ pattern: "ものか / もんか", en: "there's no way" }],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "ないではいられない", en: "can't help but" }],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "てならない", en: "can't help but" }],
  },
  {
    theme: "情感・評價",
    grammar: [
      { pattern: "てたまらない", en: "can't help but" },
      { pattern: "ことか", en: "how...!" },
    ],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "ことに", en: "emphasizes the speaker's feeling" }],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "幸いなことに", en: "fortunately" }],
  },
  {
    theme: "情感・評價",
    grammar: [
      { pattern: "ものだ", en: "describes feeling, memory, or fact" },
      { pattern: "ものがある", en: "feels like" },
    ],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "だけのことはある", en: "no wonder; as expected of" }],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "だけあって", en: "as expected, given that" }],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "も当然だ", en: "might as well; no wonder" }],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "のももっともだ", en: "no wonder" }],
  },
  {
    theme: "情感・評價",
    grammar: [
      { pattern: "て当然だ", en: "natural; a matter of course" },
      { pattern: "だけましだ", en: "better than; be grateful for" },
    ],
  },
  {
    theme: "情感・評價",
    grammar: [{ pattern: "まだしも", en: "rather; better" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "ことだ", en: "should do" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "ものではない", en: "shouldn't; impossible to" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [
      { pattern: "に越したことはない", en: "best to; nothing better than" },
      { pattern: "ねばならない", en: "have to; must" },
    ],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "てはならない", en: "must not" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "ざるを得ない", en: "cannot help but" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [
      { pattern: "よりほかない", en: "no choice but" },
      { pattern: "てはいられない", en: "can't afford to" },
    ],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "てばかりはいられない", en: "can't keep doing" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "どころではない", en: "not the time for; far from" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "どころか", en: "far from; let alone" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "ようではないか", en: "let's do" }],
  },
  {
    theme: "義務・建議・必要",
    grammar: [
      { pattern: "たまえ", en: "do; order someone to do" },
      { pattern: "お～願う", en: "please do" },
    ],
  },
  {
    theme: "義務・建議・必要",
    grammar: [{ pattern: "だけは", en: "do all one can" }],
  },
  {
    theme: "不必・其他句尾",
    grammar: [{ pattern: "なくて済む", en: "get by without" }],
  },
  {
    theme: "不必・其他句尾",
    grammar: [{ pattern: "ずに済む", en: "get by without" }],
  },
  {
    theme: "不必・其他句尾",
    grammar: [
      { pattern: "なくはない / なくもない", en: "it's not that; I may" },
      { pattern: "ぬ", en: "negative verb (traditional \u306a\u3044)" },
    ],
  },
  {
    theme: "不必・其他句尾",
    grammar: [{ pattern: "ままに", en: "as; to do as" }],
  },
  {
    theme: "不必・其他句尾",
    grammar: [{ pattern: "甲斐がある（かいがある）", en: "worth the effort" }],
  },
  {
    theme: "否定的副詞",
    grammar: [{ pattern: "ちっとも～ない", en: "not at all" }],
  },
  {
    theme: "否定的副詞",
    grammar: [{ pattern: "全く～ない", en: "not at all" }],
  },
  {
    theme: "否定的副詞",
    grammar: [
      { pattern: "何も～ない", en: "nothing; not at all" },
      { pattern: "ろくに～ない", en: "not well; not enough" },
    ],
  },
  {
    theme: "否定的副詞",
    grammar: [{ pattern: "少しも～ない", en: "not one bit" }],
  },
  {
    theme: "否定的副詞",
    grammar: [{ pattern: "として～ない", en: "not at all" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "やら～やら", en: "things like A and B" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "ては～ては", en: "repeated actions" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [
      { pattern: "とか（で）", en: "I heard that" },
      { pattern: "ということは", en: "that is to say" },
    ],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "要するに（ようするに）", en: "in short" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "ちなみに", en: "by the way" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [
      { pattern: "そう言えば（そういえば）", en: "come to think of it" },
      { pattern: "逆に（ぎゃくに）", en: "on the contrary" },
    ],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "かえって", en: "on the contrary; rather" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "以上に（いじょうに）", en: "more than" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "よほど / よっぽど", en: "very; greatly" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "少なくとも", en: "at least" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [
      { pattern: "せっかく", en: "especially; to go to trouble" },
      { pattern: "せめて", en: "at least" },
    ],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "どうせ", en: "anyhow; in any case" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "一応（いちおう）", en: "more or less; tentatively" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [
      { pattern: "いわゆる", en: "the so-called" },
      { pattern: "再び（ふたたび）", en: "again; once more" },
    ],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "もう少しで", en: "almost; nearly" }],
  },
  {
    theme: "連接詞・副詞",
    grammar: [{ pattern: "わずかに", en: "slightly; barely" }],
  },
];
