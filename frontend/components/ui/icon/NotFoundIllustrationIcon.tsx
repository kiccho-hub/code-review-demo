/**
 * 404ページ用イラストアイコン
 * 虫眼鏡とクエスチョンマークのデザイン
 */
export const NotFoundIllustrationIcon = () => (
  <svg
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ width: '200px', height: '200px' }}
  >
    <title>ページが見つかりません</title>
    <circle cx="100" cy="100" r="80" fill="#F0F9FF" />
    <circle
      cx="85"
      cy="85"
      r="35"
      stroke="#3B82F6"
      strokeWidth="4"
      fill="none"
    />
    <line
      x1="110"
      y1="110"
      x2="135"
      y2="135"
      stroke="#3B82F6"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <text
      x="85"
      y="95"
      fontSize="32"
      fill="#3B82F6"
      fontWeight="bold"
      textAnchor="middle"
    >
      ?
    </text>
  </svg>
);
