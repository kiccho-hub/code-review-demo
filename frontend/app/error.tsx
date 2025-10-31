"use client";

import { Box, Button, styled, Typography } from "@mui/material";
import Link from "next/link";
import { useEffect } from "react";
import { ROUTES } from "@/lib/constants";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * エラーバウンダリーコンポーネント
 * クライアントサイドエラーをキャッチして適切なUIを表示
 *
 * 注意: 404エラーはnot-found.tsxで処理されるため、ここでは一般的なエラーのみ扱う
 */
const Error = ({ error, reset }: ErrorProps) => {
  useEffect(() => {
    // エラーログを出力（開発環境のみ）
    if (process.env.NODE_ENV === "development") {
      console.error("🔥 [Error Boundary] Error caught:", error);
    }
  }, [error]);

  return (
    <ErrorContainer>
      <ErrorContent>
        <ErrorIcon>⚠️</ErrorIcon>
        <ErrorTitle>エラーが発生しました</ErrorTitle>
        <ErrorDescription>
          申し訳ございません。予期しないエラーが発生しました。
          <br />
          もう一度お試しいただくか、しばらく時間をおいてからアクセスしてください。
        </ErrorDescription>

        <IllustrationContainer>
          <svg
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ width: "180px", height: "180px" }}
          >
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
        </IllustrationContainer>

        {/* 開発環境でのみエラー詳細を表示 */}
        {process.env.NODE_ENV === "development" && (
          <ErrorDetails>
            <Typography variant="caption" color="error">
              {error.message}
            </Typography>
            {error.digest && (
              <Typography variant="caption" color="text.secondary">
                Error ID: {error.digest}
              </Typography>
            )}
          </ErrorDetails>
        )}

        <ButtonGroup>
          <RetryButton variant="contained" onClick={reset}>
            再試行
          </RetryButton>
          <Link href={ROUTES.NEW} passHref legacyBehavior>
            <HomeButton variant="outlined">ホームに戻る</HomeButton>
          </Link>
        </ButtonGroup>
      </ErrorContent>
    </ErrorContainer>
  );
};

export default Error;

// Styled Components

const ErrorContainer = styled(Box)({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "100vh",
  backgroundColor: "#F8FAFC",
  padding: "24px",
});

const ErrorContent = styled(Box)({
  textAlign: "center",
  maxWidth: "600px",
});

const ErrorIcon = styled("div")({
  fontSize: "64px",
  marginBottom: "24px",
});

const ErrorTitle = styled(Typography)(({ theme }) => ({
  fontSize: "28px",
  fontWeight: 700,
  color: "#0F172A",
  marginBottom: theme.spacing(2),

  [theme.breakpoints.down("sm")]: {
    fontSize: "24px",
  },
}));

const ErrorDescription = styled(Typography)(({ theme }) => ({
  fontSize: "16px",
  color: "#64748B",
  lineHeight: 1.6,
  marginBottom: theme.spacing(3),
}));

const IllustrationContainer = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  display: "flex",
  justifyContent: "center",
}));

const ErrorDetails = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.grey[100],
  padding: theme.spacing(2),
  borderRadius: theme.shape.borderRadius,
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(3),
  textAlign: "left",
  "& > *": {
    display: "block",
    marginBottom: theme.spacing(0.5),
  },
}));

const ButtonGroup = styled(Box)(({ theme }) => ({
  display: "flex",
  gap: theme.spacing(2),
  justifyContent: "center",
  flexWrap: "wrap",
}));

const RetryButton = styled(Button)({
  minWidth: "120px",
  textTransform: "none",
  fontSize: "16px",
  padding: "12px 24px",
});

const HomeButton = styled(Button)({
  minWidth: "120px",
  textTransform: "none",
  fontSize: "16px",
  padding: "12px 24px",
});
