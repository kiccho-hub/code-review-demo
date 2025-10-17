'use client';

/**
 * フッターコンポーネント
 * コピーライトとリンク
 */

import { Box, Typography, Link as MuiLink } from '@mui/material';

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        mt: 'auto',
        backgroundColor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          © {currentYear} AI Code Reviewer. All rights reserved.
        </Typography>
        <Box sx={{ display: 'flex', gap: 3 }}>
          <MuiLink
            href="#"
            color="text.secondary"
            underline="hover"
            sx={{ fontSize: '0.875rem' }}
          >
            プライバシーポリシー
          </MuiLink>
          <MuiLink
            href="#"
            color="text.secondary"
            underline="hover"
            sx={{ fontSize: '0.875rem' }}
          >
            利用規約
          </MuiLink>
          <MuiLink
            href="#"
            color="text.secondary"
            underline="hover"
            sx={{ fontSize: '0.875rem' }}
          >
            お問い合わせ
          </MuiLink>
        </Box>
      </Box>
    </Box>
  );
};
