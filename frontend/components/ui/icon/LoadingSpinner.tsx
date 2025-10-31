import { styled } from '@mui/material';

/**
 * ローディングスピナーアイコン
 * CodeInputで生成中の状態を表示
 */
export const LoadingSpinner = () => (
  <SpinnerContainer>
    <svg viewBox="0 0 24 24" fill="none">
      <title>生成中</title>
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.25"
      />
      <path
        d="M12 2a10 10 0 0110 10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  </SpinnerContainer>
);

const SpinnerContainer = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  '& svg': {
    width: '20px',
    height: '20px',
    animation: 'spin 1s linear infinite',
  },
  '@keyframes spin': {
    from: { transform: 'rotate(0deg)' },
    to: { transform: 'rotate(360deg)' },
  },
});
