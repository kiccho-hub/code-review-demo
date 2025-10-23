// アイコンのサイズ設定（32x32px）
export const size = {
  width: 32,
  height: 32,
};

// コンテンツタイプをSVGに設定
export const contentType = 'image/svg+xml';

// ファビコンを動的に生成（丸背景に</>アイコン）
export default function Icon() {
  return new Response(
    `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="16" fill="#0A1929"/>
      <text x="16" y="20" font-family="monospace" font-size="14" font-weight="bold" fill="#60A5FA" text-anchor="middle">&lt;/&gt;</text>
    </svg>`,
    {
      headers: {
        'Content-Type': 'image/svg+xml',
      },
    }
  );
}
