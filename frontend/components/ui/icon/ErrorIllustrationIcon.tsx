/**
 * エラーページ用イラストアイコン
 * 大きな赤い×印のデザイン
 */
export const ErrorIllustrationIcon = () => (
  <svg
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ width: '180px', height: '180px' }}
  >
    <title>エラーアイコン</title>
    <circle cx="100" cy="100" r="80" fill="#FEE2E2" />
    <circle
      cx="100"
      cy="100"
      r="50"
      stroke="#EF4444"
      strokeWidth="4"
      fill="none"
    />
    <line
      x1="80"
      y1="80"
      x2="120"
      y2="120"
      stroke="#EF4444"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <line
      x1="120"
      y1="80"
      x2="80"
      y2="120"
      stroke="#EF4444"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);
