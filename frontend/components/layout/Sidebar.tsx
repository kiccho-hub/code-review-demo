'use client';

import { Box, styled } from '@mui/material';
import Link from 'next/link';
import { useState } from 'react';
import { MODEL_NAMES, ROUTES } from '@/lib/constants';

// サイドバーのPropsインターフェース
interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  isAuthenticated: boolean; // 認証状態
  hideHistory?: boolean; // 履歴セクションを非表示にするかどうか
  showSearchFilter?: boolean; // 検索・フィルター機能を表示するかどうか
  recentSessions?: Array<{
    // 最近のセッション履歴（オプショナル）
    id: string;
    title: string;
    created_at: string;
  }>;
  onSearchChange?: (value: string) => void; // 検索文字列変更時のコールバック
  onModelChange?: (value: string) => void; // モデルフィルター変更時のコールバック
  onLanguageChange?: (value: string) => void; // 言語フィルター変更時のコールバック
  onPeriodChange?: (value: string) => void; // 期間フィルター変更時のコールバック
}

// 相対時間フォーマット関数
const formatRelativeTime = (dateString: string): string => {
  const now = new Date();
  const past = new Date(dateString);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return '今';
  if (diffMins < 60) return `${diffMins}分前`;
  if (diffHours < 24) return `${diffHours}時間前`;
  if (diffDays === 1) return '昨日';
  return `${diffDays}日前`;
};

// サイドバーコンポーネント
const Sidebar = ({
  isOpen,
  onToggle,
  isAuthenticated,
  hideHistory = false,
  showSearchFilter = false,
  recentSessions,
  onSearchChange,
  onModelChange,
  onLanguageChange,
  onPeriodChange,
}: SidebarProps) => {
  const [searchValue, setSearchValue] = useState('');

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    onSearchChange?.(value);
  };

  const handleModelSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onModelChange?.(e.target.value);
  };

  const handleLanguageSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onLanguageChange?.(e.target.value);
  };

  const handlePeriodSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onPeriodChange?.(e.target.value);
  };

  return (
    <SidebarContainer isOpen={isOpen} data-testid="sidebar">
      {/* サイドバーヘッダー */}
      <SidebarHeader>
        <NewChatButton>
          <PlusIcon />
          新しいチャット
        </NewChatButton>

        {/* 検索・フィルターセクション */}
        {showSearchFilter && (
          <SearchFilterSection>
            {/* 検索ボックス */}
            <SearchBoxWrapper>
              <SearchIcon />
              <SearchInput
                type="text"
                placeholder="履歴を検索..."
                value={searchValue}
                onChange={handleSearchInput}
              />
            </SearchBoxWrapper>

            {/* フィルタードロップダウン */}
            <FilterGroup>
              <FilterLabel>モデル</FilterLabel>
              <FilterSelect onChange={handleModelSelect}>
                <option value="すべてのモデル">すべてのモデル</option>
                <option value={MODEL_NAMES.TINYSWALLOW}>
                  {MODEL_NAMES.TINYSWALLOW}
                </option>
                <option value={MODEL_NAMES.GPT4O}>{MODEL_NAMES.GPT4O}</option>
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>言語</FilterLabel>
              <FilterSelect onChange={handleLanguageSelect}>
                <option value="すべての言語">すべての言語</option>
                <option value="JavaScript">JavaScript</option>
                <option value="Python">Python</option>
                <option value="TypeScript">TypeScript</option>
                <option value="Java">Java</option>
                <option value="Go">Go</option>
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>期間</FilterLabel>
              <FilterSelect onChange={handlePeriodSelect}>
                <option value="すべての期間">すべての期間</option>
                <option value="今日">今日</option>
                <option value="今週">今週</option>
                <option value="今月">今月</option>
              </FilterSelect>
            </FilterGroup>
          </SearchFilterSection>
        )}

        {/* 履歴セクションを非表示にする場合はスキップ */}
        {!hideHistory && (
          <>
            {isAuthenticated ? (
              // ログインユーザー: 履歴表示
              <HistoryHeaderRow>
                <HistoryTitle>履歴</HistoryTitle>
                <ViewAllLink href={ROUTES.HISTORY}>すべて見る →</ViewAllLink>
              </HistoryHeaderRow>
            ) : (
              // ゲストユーザー: メッセージ表示
              <GuestMessage>ログインすると履歴を保存できます</GuestMessage>
            )}
          </>
        )}
      </SidebarHeader>

      {/* サイドバーコンテンツ */}
      {/* 履歴セクションを非表示にする場合はコンテンツもスキップ */}
      {!hideHistory && (
        <SidebarContent>
          {isAuthenticated ? (
            // ログインユーザー: 履歴一覧
            recentSessions && recentSessions.length > 0 ? (
              <HistoryList data-testid="history-list">
                {recentSessions.map((session) => (
                  <HistoryItemElement key={session.id}>
                    <HistoryItemLink href={ROUTES.HISTORY_DETAIL(session.id)}>
                      <HistoryItemTitle>{session.title}</HistoryItemTitle>
                      <HistoryItemDate>
                        {formatRelativeTime(session.created_at)}
                      </HistoryItemDate>
                    </HistoryItemLink>
                  </HistoryItemElement>
                ))}
              </HistoryList>
            ) : (
              <HistoryList data-testid="history-list">
                <EmptyMessage>履歴なし</EmptyMessage>
              </HistoryList>
            )
          ) : (
            // ゲストユーザー: ログインCTA
            <LoginPrompt>
              <LoginPromptIcon>✨</LoginPromptIcon>
              <LoginPromptTitle>ログインして機能を拡張</LoginPromptTitle>
              <FeatureList>
                <FeatureItem>
                  <CheckIcon />
                  レビュー履歴の保存
                </FeatureItem>
                <FeatureItem>
                  <CheckIcon />
                  {MODEL_NAMES.GPT4O}の利用
                </FeatureItem>
                <FeatureItem>
                  <CheckIcon />
                  継続的な対話
                </FeatureItem>
              </FeatureList>
              <LoginButton href={ROUTES.LOGIN}>ログインする</LoginButton>
            </LoginPrompt>
          )}
        </SidebarContent>
      )}
    </SidebarContainer>
  );
};

export default Sidebar;

// PlusアイコンSVG
const PlusIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
    <path
      d="M10 5v10M5 10h10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

// チェックマークアイコンSVG（ゲストユーザー向け機能リスト用）
const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
    <path
      fillRule="evenodd"
      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

// 検索アイコンSVG
const SearchIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="currentColor"
    style={{
      position: 'absolute',
      left: '12px',
      top: '50%',
      transform: 'translateY(-50%)',
    }}
  >
    <path
      fillRule="evenodd"
      d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
      clipRule="evenodd"
    />
  </svg>
);

// Styled Components

const SidebarContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen: boolean }>(({ theme, isOpen }) => ({
  // 固定表示（スクロール時も常に表示）
  position: 'fixed',
  top: '64px', // Headerの高さ
  left: 0,
  height: 'calc(100vh - 64px)',
  width: isOpen ? '280px' : '0',
  minWidth: isOpen ? '280px' : '0',
  backgroundColor: theme.palette.grey[100],
  borderRight: isOpen ? `1px solid ${theme.palette.grey[300]}` : 'none',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  transition:
    'width 0.4s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  zIndex: 1200,

  // モバイル: transform方式でアニメーション
  [theme.breakpoints.down('sm')]: {
    position: 'fixed',
    left: 0,
    top: '64px',
    height: 'calc(100vh - 64px)',
    zIndex: 1200,
    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
    width: '280px',
    minWidth: '280px',
    transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  },
}));

const SidebarHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  borderBottom: `1px solid ${theme.palette.grey[300]}`,
  minWidth: '280px', // 開閉時に潰れないように
}));

const NewChatButton = styled('button')(({ theme }) => ({
  width: '100%',
  minWidth: '244px', // padding分を引いた実効サイズ (280 - 2*16 - 4 = 244)
  padding: theme.spacing(1.5, 2),
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(2),

  '&:hover': {
    boxShadow: theme.shadows[4],
    transform: 'translateY(-1px)',
  },

  '&:active': {
    transform: 'translateY(0)',
  },
}));

const HistoryHeaderRow = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});

const HistoryTitle = styled('div')(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  fontWeight: 600,
  color: theme.palette.grey[600],
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  padding: `0 ${theme.spacing(1)}`,
}));

const ViewAllLink = styled(Link)(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  fontWeight: 500,
  color: theme.palette.primary.main,
  textDecoration: 'none',
  padding: `0 ${theme.spacing(1)}`,
  transition: 'color 0.2s ease',
  '&:hover': {
    color: theme.palette.primary.dark,
  },
}));

const SidebarContent = styled(Box)({
  flex: 1,
  overflowY: 'auto',
  padding: '8px',
});

const HistoryList = styled('ul')({
  listStyle: 'none',
  padding: 0,
  margin: 0,
  minWidth: '244px', // サイドバー開閉時に潰れないように
  whiteSpace: 'nowrap', // テキストの折り返しを防ぐ
  overflow: 'hidden', // はみ出た部分を隠す
  textOverflow: 'ellipsis', // はみ出た部分に省略記号を表示
});

const EmptyMessage = styled('li')(({ theme }) => ({
  padding: theme.spacing(3, 2),
  textAlign: 'center',
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[500],
  minWidth: '244px', // サイドバー開閉時に潰れないように
}));

// 履歴アイテム用スタイルドコンポーネント

const HistoryItemElement = styled('li')(({ theme }) => ({
  listStyle: 'none',
  marginBottom: theme.spacing(0.5),
}));

const HistoryItemLink = styled(Link)(({ theme }) => ({
  display: 'block',
  padding: theme.spacing(1.5, 1),
  borderRadius: theme.shape.borderRadius,
  textDecoration: 'none',
  color: 'inherit',
  transition: 'background-color 0.2s ease',
  minHeight: '44px', // タップ可能性の確保

  '&:hover': {
    backgroundColor: theme.palette.grey[200],
  },
}));

const HistoryItemTitle = styled('div')(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  fontWeight: 500,
  color: theme.palette.text.primary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  marginBottom: theme.spacing(0.5),
}));

const HistoryItemDate = styled('div')(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  color: theme.palette.text.secondary,
}));

// ゲストユーザー向けコンポーネント

const GuestMessage = styled('div')(({ theme }) => ({
  padding: theme.spacing(1.5, 1),
  ...theme.typography.caption, // theme.typographyを使用（12px）
  color: theme.palette.grey[600],
  textAlign: 'center',
  lineHeight: 1.4,
}));

const LoginPrompt = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3, 2),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing(2),
  minWidth: '244px',
}));

const LoginPromptIcon = styled('div')(({ theme }) => ({
  ...theme.typography.h2, // theme.typographyを使用（36px）
  marginBottom: theme.spacing(0.5),
}));

const LoginPromptTitle = styled('div')(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 600,
  color: theme.palette.text.primary,
  textAlign: 'center',
}));

const FeatureList = styled('ul')(({ theme }) => ({
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  width: '100%',
}));

const FeatureItem = styled('li')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.secondary,

  '& svg': {
    color: theme.palette.primary.main,
    flexShrink: 0,
  },
}));

const LoginButton = styled(Link)(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(1.5, 2),
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body2, // theme.typographyを使用（14px）
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  textDecoration: 'none',
  marginTop: theme.spacing(1),

  '&:hover': {
    boxShadow: theme.shadows[4],
    transform: 'translateY(-1px)',
  },

  '&:active': {
    transform: 'translateY(0)',
  },
}));

// 検索・フィルター用スタイルドコンポーネント

const SearchFilterSection = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  marginTop: theme.spacing(2),
}));

const SearchBoxWrapper = styled(Box)({
  position: 'relative',
  width: '100%',
});

const SearchInput = styled('input')(({ theme }) => ({
  width: '100%',
  height: '36px',
  paddingLeft: '36px',
  paddingRight: theme.spacing(1),
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.primary,
  backgroundColor: 'white',
  transition: 'all 0.2s ease',
  boxSizing: 'border-box',

  '&::placeholder': {
    color: theme.palette.grey[500],
  },

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
    boxShadow: `0 0 0 3px ${theme.palette.primary.main}1A`,
  },
}));

const FilterGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
}));

const FilterLabel = styled('label')(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  fontWeight: 500,
  color: theme.palette.text.secondary,
  marginBottom: theme.spacing(0.5),
}));

const FilterSelect = styled('select')(({ theme }) => ({
  width: '100%',
  height: '36px',
  padding: `0 ${theme.spacing(1)}`,
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.primary,
  backgroundColor: 'white',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8L2 4h8z'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 8px center',
  paddingRight: '28px',

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
    boxShadow: `0 0 0 3px ${theme.palette.primary.main}1A`,
  },

  '&:hover': {
    borderColor: theme.palette.grey[400],
  },
}));
