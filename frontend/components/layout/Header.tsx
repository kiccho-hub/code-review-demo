'use client';

/**
 * ヘッダーコンポーネント
 * ロゴ、ナビゲーション、ユーザーメニューを含む固定ヘッダー
 * 高さ: 64px（--layout-header-height）
 */

import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { Code2 } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';

export const Header = () => {
  const { data: session } = useSession();

  return (
    <AppBar
      position="sticky"
      sx={{
        bgcolor: 'primary.900',
        height: '64px',
        boxShadow: '0 2px 4px -1px rgba(0, 0, 0, 0.06)',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', height: '64px' }}>
        {/* ロゴセクション */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Link
            href="/"
            style={{
              textDecoration: 'none',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Code2 size={28} />
            <Typography variant="h6" component="h1" sx={{ fontWeight: 600 }}>
              AI Code Reviewer
            </Typography>
          </Link>
        </Box>

        {/* ナビゲーションセクション */}
        <Box
          component="nav"
          sx={{ display: 'flex', gap: 2, alignItems: 'center' }}
        >
          <Link href="/new" passHref>
            <Button color="inherit" sx={{ fontSize: '0.875rem' }}>
              新規作成
            </Button>
          </Link>
          {session && (
            <>
              <Link href="/history" passHref>
                <Button color="inherit" sx={{ fontSize: '0.875rem' }}>
                  履歴
                </Button>
              </Link>
              <Link href="/settings" passHref>
                <Button color="inherit" sx={{ fontSize: '0.875rem' }}>
                  設定
                </Button>
              </Link>
            </>
          )}
        </Box>

        {/* ユーザーメニューセクション */}
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {session ? (
            <>
              <Typography sx={{ color: 'white', fontSize: '0.875rem' }}>
                {session.user?.name || 'ユーザー'}
              </Typography>
              <Button
                color="inherit"
                onClick={() => signOut()}
                sx={{ fontSize: '0.875rem' }}
              >
                ログアウト
              </Button>
            </>
          ) : (
            <Link href="/login" passHref>
              <Button color="inherit" sx={{ fontSize: '0.875rem' }}>
                ログイン
              </Button>
            </Link>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};
