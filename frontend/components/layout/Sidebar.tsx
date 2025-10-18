'use client';

import { Box, styled } from '@mui/material';
import { useState } from 'react';
import Link from 'next/link';

// サイドバーのPropsインターフェース
interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  isAuthenticated: boolean; // 認証状態
  hideHistory?: boolean; // 履歴セクションを非表示にするかどうか
}

// サイドバーコンポーネント
const Sidebar = ({
  isOpen,
  onToggle,
  isAuthenticated,
  hideHistory = false,
}: SidebarProps) => {
  return (
    <SidebarContainer isOpen={isOpen} data-testid="sidebar">
      {/* サイドバーヘッダー */}
      <SidebarHeader>
        <NewChatButton>
          <PlusIcon />
          新しいチャット
        </NewChatButton>

        {/* 履歴セクションを非表示にする場合はスキップ */}
        {!hideHistory && (
          <>
            {isAuthenticated ? (
              // ログインユーザー: 履歴表示
              <HistoryHeaderRow>
                <HistoryTitle>履歴</HistoryTitle>
                <ViewAllLink href="/history">すべて見る →</ViewAllLink>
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
            <HistoryList data-testid="history-list">
              <EmptyMessage>履歴なし</EmptyMessage>
            </HistoryList>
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
                  GPT-4oの利用
                </FeatureItem>
                <FeatureItem>
                  <CheckIcon />
                  継続的な対話
                </FeatureItem>
              </FeatureList>
              <LoginButton href="/login">ログインする</LoginButton>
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
  fontSize: '1rem',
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
  fontSize: '0.75rem',
  fontWeight: 600,
  color: theme.palette.grey[600],
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  padding: `0 ${theme.spacing(1)}`,
}));

const ViewAllLink = styled(Link)(({ theme }) => ({
  fontSize: '0.75rem',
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
  fontSize: '0.875rem',
  color: theme.palette.grey[500],
  minWidth: '244px', // サイドバー開閉時に潰れないように
}));

// ゲストユーザー向けコンポーネント

const GuestMessage = styled('div')(({ theme }) => ({
  padding: theme.spacing(1.5, 1),
  fontSize: '0.75rem',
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
  fontSize: '2rem',
  marginBottom: theme.spacing(0.5),
}));

const LoginPromptTitle = styled('div')(({ theme }) => ({
  fontSize: '1rem',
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
  fontSize: '0.875rem',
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
  fontSize: '0.875rem',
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
