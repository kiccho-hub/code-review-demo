/**
 * Sparkles/AIアイコン
 * ChatEmptyStateとReviewResultで使用
 * gradientIds指定時はグラデーション版、未指定時はシンプル版
 */

interface SparklesIconProps {
  width?: number;
  height?: number;
  gradient1Id?: string;
  gradient2Id?: string;
  gradient3Id?: string;
}

export const SparklesIcon = ({
  width = 48,
  height = 48,
  gradient1Id,
  gradient2Id,
  gradient3Id,
}: SparklesIconProps) => {
  const hasGradient = !!(gradient1Id && gradient2Id && gradient3Id);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>AIアシスタント</title>
      <path
        d="M12 3L13.5 7.5L18 9L13.5 10.5L12 15L10.5 10.5L6 9L10.5 7.5L12 3Z"
        fill={hasGradient ? `url(#${gradient1Id})` : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 3L19.5 4.5L21 5L19.5 5.5L19 7L18.5 5.5L17 5L18.5 4.5L19 3Z"
        fill={hasGradient ? `url(#${gradient2Id})` : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 16L19.5 17.5L21 18L19.5 18.5L19 20L18.5 18.5L17 18L18.5 17.5L19 16Z"
        fill={hasGradient ? `url(#${gradient3Id})` : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {hasGradient && (
        <defs>
          <linearGradient
            id={gradient1Id}
            x1="6"
            y1="3"
            x2="18"
            y2="15"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#3B82F6" />
            <stop offset="1" stopColor="#8B5CF6" />
          </linearGradient>
          <linearGradient
            id={gradient2Id}
            x1="17"
            y1="3"
            x2="21"
            y2="7"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#EC4899" />
          </linearGradient>
          <linearGradient
            id={gradient3Id}
            x1="17"
            y1="16"
            x2="21"
            y2="20"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#EC4899" />
            <stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
      )}
    </svg>
  );
};
