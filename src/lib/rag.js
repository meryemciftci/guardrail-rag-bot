const STOP_WORDS = new Set([
  "bir", "bu", "ile", "için", "den", "dan", "nin", "nın", "nun", "nün",
  "da", "de", "te", "ta", "ve", "ya", "ki", "mi", "mu", "mü", "mı",
  "ise", "gibi", "kadar", "her", "daha", "olarak", "olan", "veya",
  "ancak", "fakat", "ama", "çünkü", "şayet", "eğer", "değil", "hem",
  "nasıl", "nedir", "neler", "hangi", "neye", "neyi", "benim", "senin",
  "onun", "bunu", "şunu", "bana", "sana", "ona", "bize", "size",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\wçğıöşüÇĞIÖŞÜ\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

// Term frequency in a token array
function termFreq(tokens, term) {
  return tokens.filter((t) => t === term).length;
}

// Partial match score (substring containment)
function partialMatch(queryTokens, docTokens) {
  let score = 0;
  for (const qt of queryTokens) {
    for (const dt of docTokens) {
      if (qt !== dt && (dt.includes(qt) || qt.includes(dt))) {
        score += 0.4;
      }
    }
  }
  return score;
}

// Category keyword boost map
const CATEGORY_KEYWORDS = {
  "Miras Hukuku": [
    "miras", "mirasçı", "vasiyet", "veraset", "tereke", "saklı",
    "tenkis", "ret", "reddi", "mirasbırakan", "muris", "intikal",
  ],
  "Kira Hukuku": [
    "kira", "kiracı", "kiralayan", "kiralamak", "tahliye", "depozito",
    "fesih", "uzama", "kiralanmış", "kiralık", "konut", "işyeri",
  ],
  "İş Hukuku": [
    "işçi", "işveren", "kıdem", "ihbar", "ücret", "fesih", "tazminat",
    "çalışma", "iş", "işyeri", "sözleşme", "istifa", "işten",
  ],
  "Tüketici Hukuku": [
    "tüketici", "ayıplı", "garanti", "iade", "cayma", "değişim",
    "satıcı", "satın", "ürün", "mal", "hizmet", "şikayet",
  ],
  "Sözleşme Hukuku": [
    "sözleşme", "borç", "tazminat", "alacak", "borclu", "alacaklı",
    "fesih", "iptal", "ifa", "hata", "yanılma", "hile",
  ],
};

export function retrieve(query, docs, k = 3) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const querySet = new Set(queryTokens);

  const scored = docs.map((doc) => {
    const docTokens = tokenize(doc.content + " " + doc.title);

    // Exact token overlap
    let exactScore = 0;
    for (const qt of querySet) {
      const tf = termFreq(docTokens, qt);
      if (tf > 0) exactScore += 1 + Math.log(tf);
    }

    // Partial match
    const partial = partialMatch(queryTokens, docTokens);

    // Category boost
    let catBoost = 0;
    for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      if (doc.category === cat) {
        const matches = keywords.filter((kw) =>
          queryTokens.some((qt) => qt.includes(kw) || kw.includes(qt))
        ).length;
        catBoost += matches * 3;
      }
    }

    // Title match bonus
    const titleTokens = tokenize(doc.title);
    let titleScore = 0;
    for (const qt of querySet) {
      if (titleTokens.some((tt) => tt.includes(qt) || qt.includes(tt))) {
        titleScore += 2;
      }
    }

    const total = exactScore + partial + catBoost + titleScore;
    return { ...doc, score: total };
  });

  return scored
    .filter((d) => d.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function buildContext(chunks) {
  if (chunks.length === 0) return "";
  return chunks
    .map(
      (c, i) =>
        `[BELGE ${i + 1}] Başlık: ${c.title}\nKaynak: ${c.source}\nİçerik: ${c.content}`
    )
    .join("\n\n---\n\n");
}
