/**
 * プログラミング言語の自動判定ユーティリティ（強化版パターンベース）
 * コード内容から特徴的なパターンで言語を推測する
 *
 * 対応言語（10言語）:
 * - TypeScript, JavaScript, Python, Java, Go, Rust
 * - C++, C#, PHP, Ruby
 *
 * @param code - 判定対象のコード文字列
 * @returns 判定されたプログラミング言語（javascript: デフォルト）
 */

interface LanguageSignature {
  keywords: RegExp[];
  patterns: RegExp[];
  weight: number;
}

// 言語ごとの特徴的なパターン定義（優先度順）
const languageSignatures: Record<string, LanguageSignature> = {
  // TypeScript（最優先）
  typescript: {
    keywords: [
      /\b(interface|type\s+\w+\s*=|enum)\s+\w+/,
      /:\s*(string|number|boolean|any|void|never)\b/,
      /\bas\s+(const|string|number|any)\b/,
      /<T>|<[A-Z][a-zA-Z]*>/,
    ],
    patterns: [/\.tsx?/, /\bRecord</, /\bPartial</],
    weight: 100,
  },

  // Python
  python: {
    keywords: [
      /\bdef\s+\w+\s*\([^)]*\)\s*:/,
      /\bif\s+__name__\s*==\s*['"]__main__['"]/,
      /\bimport\s+\w+|from\s+\w+\s+import/,
      /\b(elif|pass|lambda|yield|with)\b/,
    ],
    patterns: [/^\s{4}\w+/m, /^class\s+\w+.*:$/m, /@\w+\s*\n\s*def/],
    weight: 90,
  },

  // Rust
  rust: {
    keywords: [
      /\bfn\s+\w+/,
      /\bimpl\s+(\w+\s+for\s+)?\w+/,
      /\bpub\s+(fn|struct|enum|trait)/,
      /\b(let\s+mut|&mut|&str)\b/,
    ],
    patterns: [/->/, /\|\w+\|/, /::\w+/, /\bSome\(|None\b/, /\bOk\(|Err\(/],
    weight: 95,
  },

  // Go
  go: {
    keywords: [
      /\bpackage\s+\w+/,
      /\bfunc\s+(\(\w+\s+\*?\w+\)\s+)?\w+/,
      /\bimport\s+\([\s\S]*?\)/,
      /\b(defer|goroutine|chan)\b/,
    ],
    patterns: [/:=/, /func\s+\(\w+\s+\*?\w+\)/, /\berr\s+!=\s+nil/],
    weight: 90,
  },

  // Java
  java: {
    keywords: [
      /\bpublic\s+class\s+\w+/,
      /\bpublic\s+static\s+void\s+main/,
      /\b(private|protected|public)\s+(static\s+)?(final\s+)?[\w<>[\]]+\s+\w+/,
      /\b(extends|implements|throws)\b/,
    ],
    patterns: [/@Override|@Deprecated/, /System\.(out|err)\./, /new\s+\w+</],
    weight: 85,
  },

  // C++
  cpp: {
    keywords: [
      /#include\s*<[\w.]+>/,
      /\b(std::|using\s+namespace\s+std)/,
      /\b(class|struct|template|typename)\b/,
      /\b(public|private|protected):\s*$/m,
    ],
    patterns: [/cout\s*<<|cin\s*>>/, /->/, /::/, /\bvector<|map</],
    weight: 85,
  },

  // C#
  csharp: {
    keywords: [
      /\bnamespace\s+\w+/,
      /\b(public|private|protected)\s+(static\s+)?(class|interface|struct)\s+\w+/,
      /\busing\s+System/,
      /\b(async|await|var|dynamic)\b/,
    ],
    patterns: [/\[.*\]\s*\n\s*(public|private)/, /=>/, /Console\./],
    weight: 85,
  },

  // PHP
  php: {
    keywords: [
      /<\?php/,
      /\$\w+/,
      /\bfunction\s+\w+\s*\(/,
      /\b(echo|print|require|include)\b/,
    ],
    patterns: [/->/, /\barray\(/, /\bnew\s+\w+/, /;$/m],
    weight: 95,
  },

  // Ruby
  ruby: {
    keywords: [
      /\bdef\s+\w+/,
      /\bend\b/,
      /\b(require|class|module|attr_accessor)\b/,
      /\b(puts|p|print)\b/,
    ],
    patterns: [/\|(\w+,?\s*)+\|/, /@@?\w+/, /::\w+/, /\bdo\b.*\bend\b/],
    weight: 85,
  },

  // JavaScript（最後にチェック）
  javascript: {
    keywords: [
      /\bfunction\s+\w+/,
      /\b(const|let|var)\s+\w+/,
      /\b(import|export)\s+/,
      /\b(async|await|Promise)\b/,
    ],
    patterns: [
      /console\.(log|error|warn)/,
      /document\.|window\./,
      /=>/,
      /\${.*}/,
    ],
    weight: 70,
  },
};

/**
 * コードの特徴をスコアリングして言語を判定
 */
const scoreLanguage = (code: string, signature: LanguageSignature): number => {
  let score = 0;

  // キーワードマッチ（高スコア）
  signature.keywords.forEach((pattern) => {
    if (pattern.test(code)) {
      score += 10;
    }
  });

  // パターンマッチ（中スコア）
  signature.patterns.forEach((pattern) => {
    if (pattern.test(code)) {
      score += 5;
    }
  });

  return score * (signature.weight / 100);
};

/**
 * プログラミング言語を自動判定（同期）
 */
export const detectLanguage = async (code: string): Promise<string> => {
  // 空文字またはホワイトスペースのみの場合はデフォルト
  if (!code || code.trim().length === 0) {
    return 'javascript';
  }

  const normalizedCode = code;
  const scores: Record<string, number> = {};

  // 各言語のスコアを計算
  for (const [lang, signature] of Object.entries(languageSignatures)) {
    scores[lang] = scoreLanguage(normalizedCode, signature);
  }

  // 最高スコアの言語を取得
  let maxScore = 0;
  let detectedLang = 'javascript';

  for (const [lang, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      detectedLang = lang;
    }
  }

  // スコアが一定以上の場合のみ採用（信頼度チェック）
  if (maxScore < 10) {
    console.log('🔍 Low confidence, using fallback: javascript');
    return 'javascript';
  }

  console.log(
    `🔍 Language detected: ${detectedLang} (score: ${maxScore.toFixed(1)})`
  );
  return detectedLang;
};

/**
 * モデルの事前ロード（互換性のため残す、何もしない）
 */
export const preloadLanguageDetectionModel = async (): Promise<void> => {
  // パターンベースなので事前ロード不要
  return;
};
