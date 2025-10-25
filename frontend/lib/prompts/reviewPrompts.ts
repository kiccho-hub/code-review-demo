/**
 * レビュー観点別プロンプト生成
 */

// デフォルトレビュー観点の定義
export const REVIEW_PROMPTS = {
  overall: {
    label: '総評',
    description: '全観点を網羅した総合レビュー',
    prompt: `以下のコードを総合的にレビューしてください。
セキュリティ、パフォーマンス、保守性、可読性のすべての観点から問題点と改善提案を行ってください。`,
  },
  security: {
    label: 'セキュリティ',
    description: '脆弱性、認証、暗号化の問題',
    prompt: `以下のコードをセキュリティの観点からレビューしてください。
特に、SQLインジェクション、XSS、認証・認可、暗号化、機密情報の扱いに注目してください。`,
  },
  performance: {
    label: 'パフォーマンス',
    description: '速度、メモリ、アルゴリズムの最適化',
    prompt: `以下のコードをパフォーマンスの観点からレビューしてください。
計算量、メモリ使用量、不要な処理、キャッシュの活用可能性を分析してください。`,
  },
  maintainability: {
    label: '保守性',
    description: '構造、責務分離、テスタビリティ',
    prompt: `以下のコードを保守性の観点からレビューしてください。
SOLID原則、責務分離、テスタビリティ、拡張性について評価してください。`,
  },
  readability: {
    label: '可読性',
    description: '命名、コメント、構造の明確さ',
    prompt: `以下のコードを可読性の観点からレビューしてください。
変数名・関数名の適切さ、コメントの質、コード構造の明確さを評価してください。`,
  },
} as const;

export type ReviewPerspective = keyof typeof REVIEW_PROMPTS;

// カスタム観点の型定義
export interface CustomPerspective {
  id: string;
  label: string; // 最大10文字
  prompt: string; // 最大1000文字
}

/**
 * レビュープロンプトを生成
 */
export const generateReviewPrompt = (
  code: string,
  language: string,
  perspective: ReviewPerspective | CustomPerspective
): string => {
  // 基本情報
  const baseInfo = `
言語: ${language}
タスク: コードレビューと改善提案
`;

  // 観点別プロンプト取得
  const perspectivePrompt =
    typeof perspective === 'string'
      ? REVIEW_PROMPTS[perspective].prompt
      : perspective.prompt;

  // 出力フォーマット指定（仕様書準拠）
  const outputFormat = `
必ず以下のフォーマットで回答してください：

==CONTENT==
# コードレビュー結果

${perspectivePrompt}

レビュー結果をMarkdown形式で詳細に記述してください。
問題点、改善提案、良い点を含めてください。

==CODE==
// 改善後の完全なコード
// 元のコードを改善したものを記述してください
==END==
`;

  return `
${baseInfo}

\`\`\`${language}
${code}
\`\`\`

${outputFormat}
`;
};

/**
 * デフォルト観点のリストを取得
 */
export const getDefaultPerspectives = () => {
  return Object.entries(REVIEW_PROMPTS).map(([key, value]) => ({
    id: key,
    label: value.label,
    description: value.description,
  }));
};
