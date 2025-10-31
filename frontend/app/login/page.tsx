'use client';

import WifiOffIcon from '@mui/icons-material/WifiOff';
import { Box, Tooltip } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useEffect, useRef } from 'react';
import Banner from '@/components/ui/Banner';
import { GoogleIcon, LogoIcon, ShieldCheckIcon } from '@/components/ui/icon';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import { MODEL_NAMES, ROUTES } from '@/lib/constants';

/**
 * ログインページコンポーネント
 * Google OAuth 2.0によるログインとゲストアクセスを提供
 */
const LoginPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOnline = useNetworkState();
  const { showToast } = useToast();
  const prevOnlineRef = useRef<boolean>(isOnline);

  /**
   * オンライン/オフライン状態変化のToast表示
   */
  useEffect(() => {
    if (prevOnlineRef.current === false && isOnline === true) {
      showToast('オンラインに戻りました', 'success');
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, showToast]);

  /**
   * 認証エラー時のToast表示
   */
  useEffect(() => {
    const error = searchParams.get('error');

    if (error === 'OAuthCallback' || error === 'OAuthCreateAccount') {
      showToast('ログインに失敗しました。もう一度お試しください。', 'error');
    } else if (error === 'Verification') {
      showToast('メール認証に失敗しました。もう一度お試しください。', 'error');
    } else if (error) {
      // その他のエラー
      showToast('ログインに失敗しました。もう一度お試しください。', 'error');
    }
  }, [searchParams, showToast]);

  /**
   * Googleログインボタンのクリックハンドラー
   */
  const handleGoogleSignIn = () => {
    if (!isOnline) return;
    signIn('google', { callbackUrl: ROUTES.NEW });
  };

  /**
   * ゲストアクセスボタンのクリックハンドラー
   * ゲストとしてリダイレクト（SessionStorageは使用しない）
   */
  const handleGuestAccess = () => {
    router.push(ROUTES.NEW);
  };

  return (
    <LoginContainer>
      {/* アニメーション背景 */}
      <AnimatedBackground>
        <FloatingShapeBlue delay="0s" />
        <FloatingShapePurple delay="5s" />
        <FloatingShapeLightBlue delay="10s" />
      </AnimatedBackground>

      {/* メインコンテンツ */}
      <ContentBox>
        <LoginCard>
          {/* ロゴセクション */}
          <LogoSection data-testid="login-logo">
            <LogoBox>
              <LogoIcon />
            </LogoBox>
            <PageTitle>AI Code Reviewer</PageTitle>
            <PageSubtitle>
              AIによる高度なコードレビューで
              <Box
                component="br"
                sx={{
                  display: { xs: 'block', md: 'none' }, // モバイルのみ改行表示
                }}
              />
              コード品質を向上
            </PageSubtitle>
          </LogoSection>

          {/* オフラインバナー - カード内の最上部 */}
          {!isOnline && (
            <Box sx={{ mb: 3 }}>
              <Banner
                severity="warning"
                icon={<WifiOffIcon color="warning" />}
                title="オフライン"
                description="インターネット接続がありません。オンラインに接続してください。"
              />
            </Box>
          )}

          {/* ログインメリットセクション */}
          <LoginBenefitsSection data-testid="login-benefits">
            <SectionTitle>ログインするメリット</SectionTitle>
            <SectionDescription>
              Googleアカウントでログインすると
              <Box
                component="br"
                sx={{
                  display: { xs: 'block', md: 'none' }, // モバイルのみ改行表示
                }}
              />
              以下の機能が利用できます
            </SectionDescription>

            {/* 機能リスト */}
            <FeatureList data-testid="feature-list">
              <FeatureItem>
                <FeatureIcon>🤖</FeatureIcon>
                <Box>
                  <FeatureTitle>2種類のAIモデルを選択可能</FeatureTitle>
                  <FeatureDescription>
                    {MODEL_NAMES.TINYSWALLOW}（オンデバイス）と
                    {MODEL_NAMES.GPT4O}（クラウド）から選択できます
                  </FeatureDescription>
                </Box>
              </FeatureItem>
              <FeatureItem>
                <FeatureIcon>📝</FeatureIcon>
                <Box>
                  <FeatureTitle>レビュー履歴の保存と検索</FeatureTitle>
                  <FeatureDescription>
                    過去のレビューを永続的に保存し、いつでも検索・参照できます
                  </FeatureDescription>
                </Box>
              </FeatureItem>
              <FeatureItem>
                <FeatureIcon>🔒</FeatureIcon>
                <Box>
                  <FeatureTitle>OpenAI APIキーの安全な管理</FeatureTitle>
                  <FeatureDescription>
                    APIキーは暗号化して安全に保存され、GPT-4oを利用できます
                  </FeatureDescription>
                </Box>
              </FeatureItem>
            </FeatureList>
          </LoginBenefitsSection>

          {/* Googleログインボタン */}
          <LoginButtonSection>
            <Tooltip title={!isOnline ? 'オンライン接続が必要です' : ''} arrow>
              <span style={{ display: 'block' }}>
                <GoogleLoginButton
                  onClick={handleGoogleSignIn}
                  data-testid="google-login-button"
                  disabled={!isOnline}
                >
                  <GoogleIcon />
                  Googleでログイン
                </GoogleLoginButton>
              </span>
            </Tooltip>

            {/* セキュリティバッジ */}
            <SecurityBadgeWrapper data-testid="security-badge">
              <SecurityBadge>
                <ShieldCheckIcon />
                Google OAuth 2.0で安全に認証
              </SecurityBadge>
            </SecurityBadgeWrapper>
          </LoginButtonSection>

          {/* 区切り線 */}
          <DividerContainer>
            <DividerLineLeft />
            または
            <DividerLineRight />
          </DividerContainer>

          {/* ゲストアクセス */}
          <GuestAccessBox>
            <GuestAccessTitle data-testid="guest-access-title">
              🚀 ゲストとして続ける
            </GuestAccessTitle>
            <GuestAccessDescription data-testid="guest-access-description">
              ログインせずに{MODEL_NAMES.TINYSWALLOW}
              （オンデバイスAI）を使用できます。コードレビューはブラウザ内で実行され、履歴は保存されません。
            </GuestAccessDescription>
            <Tooltip title={!isOnline ? 'オンライン接続が必要です' : ''} arrow>
              <span style={{ display: 'block' }}>
                <GuestButton
                  onClick={handleGuestAccess}
                  data-testid="guest-access-button"
                  disabled={!isOnline}
                >
                  ゲストで始める
                </GuestButton>
              </span>
            </Tooltip>
          </GuestAccessBox>

          {/* フッターセクション */}
          <FooterSection data-testid="footer-section">
            <FooterLinks>
              <FooterLink href="#" data-testid="terms-link">
                利用規約
              </FooterLink>
              <FooterDivider>•</FooterDivider>
              <FooterLink href="#" data-testid="privacy-link">
                プライバシーポリシー
              </FooterLink>
              <FooterDivider>•</FooterDivider>
              <FooterLink href="#" data-testid="help-link">
                ヘルプ
              </FooterLink>
            </FooterLinks>
          </FooterSection>
        </LoginCard>
      </ContentBox>
    </LoginContainer>
  );
};

export default LoginPage;

/**
 * ログインページ全体のコンテナ（グラデーション背景）
 */
const LoginContainer = styled(Box)({
  display: 'flex',
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #0A1929 0%, #4C1D95 100%)',
  position: 'relative',
  overflow: 'hidden',
});

/**
 * アニメーション背景のコンテナ
 */
const AnimatedBackground = styled(Box)({
  position: 'absolute',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  zIndex: 0,
});

/**
 * 浮遊する背景図形（アニメーション付き）- ベース
 */
const FloatingShapeBase = styled(Box)<{ delay?: string }>(
  ({ delay = '0s' }) => ({
    position: 'absolute',
    borderRadius: '50%',
    opacity: 0.1,
    animation: 'float 20s infinite ease-in-out',
    animationDelay: delay,
    '@keyframes float': {
      '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
      '33%': { transform: 'translate(50px, -50px) scale(1.1)' },
      '66%': { transform: 'translate(-30px, 30px) scale(0.9)' },
    },
  })
);

/**
 * 青色の浮遊図形
 */
const FloatingShapeBlue = styled(FloatingShapeBase)({
  width: '300px',
  height: '300px',
  background: '#60A5FA',
  top: '10%',
  left: '10%',
});

/**
 * 紫色の浮遊図形
 */
const FloatingShapePurple = styled(FloatingShapeBase)({
  width: '200px',
  height: '200px',
  background: '#C084FC',
  top: '60%',
  right: '15%',
});

/**
 * 水色の浮遊図形
 */
const FloatingShapeLightBlue = styled(FloatingShapeBase)({
  width: '150px',
  height: '150px',
  background: '#93C5FD',
  bottom: '20%',
  left: '20%',
});

/**
 * メインコンテンツのラッパー
 */
const ContentBox = styled(Box)(({ theme }) => ({
  position: 'relative',
  zIndex: 1,
  display: 'flex',
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  padding: `${theme.spacing(3)} ${theme.spacing(2)}`,
  [theme.breakpoints.up('sm')]: {
    padding: theme.spacing(6),
  },
}));

/**
 * ログインカード（白背景、フェードインアニメーション）
 */
const LoginCard = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: '24px',
  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  padding: theme.spacing(6, 4), // 48px 32px（デスクトップ）
  maxWidth: '640px',
  width: '100%',
  textAlign: 'center',
  animation: 'fadeInUp 0.6s ease-out',
  '@keyframes fadeInUp': {
    from: {
      opacity: 0,
      transform: 'translateY(20px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(3, 2), // 24px 16px（モバイル）
  },
}));

/**
 * アプリロゴボックス（グラデーション背景）
 */
const LogoBox = styled(Box)({
  width: '80px',
  height: '80px',
  margin: '0 auto 16px',
  background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
  borderRadius: '24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  boxShadow:
    '0 20px 25px -5px rgba(59, 130, 246, 0.1), 0 8px 10px -6px rgba(59, 130, 246, 0.1)',
});

/**
 * ページタイトル（H1）
 */
const PageTitle = styled('h1')({
  fontSize: '1.875rem',
  fontWeight: 700,
  color: '#0F172A',
  marginBottom: '8px',
  letterSpacing: '-0.025em',
});

/**
 * ページサブタイトル（説明文）
 */
const PageSubtitle = styled('p')({
  fontSize: '1rem',
  color: '#64748B',
  lineHeight: 1.625,
  margin: 0,
});

/**
 * セクションタイトル（H2）
 */
const SectionTitle = styled('h2')({
  fontSize: '1.5rem',
  fontWeight: 700,
  color: '#0F172A',
  marginBottom: '12px',
});

/**
 * セクション説明文
 */
const SectionDescription = styled('p')({
  fontSize: '1rem',
  color: '#64748B',
  lineHeight: 1.625,
  marginBottom: '24px',
});

/**
 * Googleログインボタン
 */
const GoogleLoginButton = styled('button')({
  width: '100%',
  height: '56px',
  backgroundColor: 'white',
  border: '2px solid #CBD5E1',
  borderRadius: '16px',
  fontSize: '1.125rem',
  fontWeight: 500,
  color: '#334155',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
  boxShadow:
    '0 1px 3px 0 rgba(59, 130, 246, 0.1), 0 1px 2px -1px rgba(59, 130, 246, 0.1)',
  '&:hover:not(:disabled)': {
    backgroundColor: '#F8FAFC',
    borderColor: '#60A5FA',
    boxShadow:
      '0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -4px rgba(59, 130, 246, 0.1)',
    transform: 'translateY(-2px)',
  },
  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
});

/**
 * ロゴセクション
 */
const LogoSection = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(5),
}));

/**
 * ログインメリットセクション
 */
const LoginBenefitsSection = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(5),
}));

/**
 * ログインボタンセクション
 */
const LoginButtonSection = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(3),
}));

/**
 * セキュリティバッジラッパー
 */
const SecurityBadgeWrapper = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(2),
}));

/**
 * セキュリティバッジ
 */
const SecurityBadge = styled(Box)({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 16px',
  backgroundColor: '#F0FDF4',
  border: '1px solid #BBF7D0',
  borderRadius: '9999px',
  fontSize: '0.75rem',
  color: '#15803D',
});

/**
 * 機能リスト（UL）
 */
const FeatureList = styled('ul')({
  listStyle: 'none',
  padding: 0,
  margin: 0,
  textAlign: 'left',
});

/**
 * 機能リストアイテム（LI）
 */
const FeatureItem = styled('li')(({ theme }) => ({
  display: 'flex',
  alignItems: 'start',
  gap: '12px',
  marginBottom: theme.spacing(2),
  padding: theme.spacing(2),
  backgroundColor: '#F8FAFC',
  borderRadius: '12px',
  borderLeft: '3px solid #60A5FA',
  '&:last-child': {
    marginBottom: 0,
  },
}));

/**
 * 機能アイコン
 */
const FeatureIcon = styled('span')({
  fontSize: '1.5rem',
  flexShrink: 0,
});

/**
 * 機能タイトル
 */
const FeatureTitle = styled('div')({
  fontSize: '1rem',
  fontWeight: 600,
  color: '#0F172A',
  marginBottom: '4px',
});

/**
 * 機能説明文
 */
const FeatureDescription = styled('div')({
  fontSize: '0.875rem',
  color: '#64748B',
  lineHeight: 1.625,
});

/**
 * 区切り線コンテナ
 */
const DividerContainer = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  margin: '24px 0',
  color: '#94A3B8',
  fontSize: '0.875rem',
});

/**
 * 区切り線（左側）
 */
const DividerLineLeft = styled(Box)(({ theme }) => ({
  flex: 1,
  height: '1px',
  backgroundColor: '#CBD5E1',
  marginRight: theme.spacing(2),
}));

/**
 * 区切り線（右側）
 */
const DividerLineRight = styled(Box)(({ theme }) => ({
  flex: 1,
  height: '1px',
  backgroundColor: '#CBD5E1',
  marginLeft: theme.spacing(2),
}));

/**
 * ゲストアクセスボックス
 */
const GuestAccessBox = styled(Box)(({ theme }) => ({
  padding: '20px',
  backgroundColor: '#F0F9FF',
  border: '1px solid #BAE6FD',
  borderRadius: '12px',
  marginBottom: theme.spacing(3),
}));

/**
 * ゲストアクセスタイトル（H3）
 */
const GuestAccessTitle = styled('h3')({
  fontSize: '1rem',
  fontWeight: 600,
  color: '#0F172A',
  marginBottom: '8px',
  margin: '0 0 8px 0',
});

/**
 * ゲストアクセス説明文
 */
const GuestAccessDescription = styled('p')({
  fontSize: '0.875rem',
  color: '#334155',
  lineHeight: 1.625,
  marginBottom: '16px',
});

/**
 * ゲストアクセスボタン
 */
const GuestButton = styled('button')({
  width: '100%',
  height: '48px',
  backgroundColor: '#0EA5E9',
  color: 'white',
  border: 'none',
  borderRadius: '12px',
  fontSize: '1rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover:not(:disabled)': {
    backgroundColor: '#0284C7',
  },
  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
});

/**
 * フッターセクション
 */
const FooterSection = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(3),
  paddingTop: theme.spacing(3),
  borderTop: '1px solid #E2E8F0',
}));

/**
 * フッターリンクコンテナ
 */
const FooterLinks = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  flexWrap: 'wrap',
});

/**
 * フッターリンク
 */
const FooterLink = styled('a')({
  fontSize: '0.875rem',
  color: '#64748B',
  textDecoration: 'none',
  transition: 'color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    color: '#3B82F6',
    textDecoration: 'underline',
  },
});

/**
 * フッターリンク区切り文字
 */
const FooterDivider = styled('span')({
  fontSize: '0.875rem',
  color: '#CBD5E1',
});
