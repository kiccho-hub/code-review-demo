'use client';

import { Box, Container, Link as MuiLink, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';

// GitHubアイコンSVG（レスポンシブ対応）
const GitHubIconWrapper = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  '& svg': {
    width: '20px',
    height: '20px',
    marginRight: '4px',
    [theme.breakpoints.down('sm')]: {
      width: '16px',
      height: '16px',
      marginRight: '2px',
    },
  },
}));

const GitHubIcon = () => (
  <GitHubIconWrapper>
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1.27a11 11 0 00-3.48 21.46c.55.09.73-.28.73-.55v-1.84c-3.03.64-3.67-1.46-3.67-1.46-.55-1.29-1.28-1.65-1.28-1.65-.92-.65.1-.65.1-.65 1.1 0 1.73 1.1 1.73 1.1.92 1.65 2.57 1.2 3.21.92a2 2 0 01.64-1.47c-2.47-.27-5.04-1.19-5.04-5.5 0-1.1.46-2.1 1.2-2.84a3.76 3.76 0 010-2.93s.91-.28 3.11 1.1c1.8-.49 3.7-.49 5.5 0 2.1-1.38 3.02-1.1 3.02-1.1a3.76 3.76 0 010 2.93c.83.74 1.2 1.74 1.2 2.94 0 4.21-2.57 5.13-5.04 5.4.45.37.82.92.82 2.02v3.03c0 .27.1.64.73.55A11 11 0 0012 1.27" />
    </svg>
  </GitHubIconWrapper>
);

// メインコンポーネント
export const Footer = () => {
  return (
    <FooterContainer>
      <Container maxWidth="lg">
        <FooterContent>
          <BrandText variant="body2">AI Code Reviewer</BrandText>
          <LinkGroup>
            <FooterLink href="#">プライバシーポリシー</FooterLink>
            <FooterLink href="#">利用規約</FooterLink>
            <FooterLink
              href="https://github.com/kiccho-hub/code-review-demo"
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon />
              GitHub
            </FooterLink>
          </LinkGroup>
        </FooterContent>
      </Container>
    </FooterContainer>
  );
};

// Styled Components
const FooterContainer = styled('footer')({
  padding: '32px 24px',
  backgroundColor: '#1F2937',
  color: 'white',
});

const FooterContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '16px',
  [theme.breakpoints.up('sm')]: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
}));

const BrandText = styled(Typography)({
  color: 'rgba(255, 255, 255, 0.9)',
  fontSize: '14px',
});

const LinkGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: '24px',
  alignItems: 'center',
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'center',
  [theme.breakpoints.down('sm')]: {
    gap: '12px',
    flexWrap: 'nowrap',
    fontSize: '12px',
  },
  [theme.breakpoints.up('sm')]: {
    justifyContent: 'flex-end',
  },
}));

const FooterLink = styled(MuiLink)(({ theme }) => ({
  color: 'rgba(255, 255, 255, 0.7)',
  textDecoration: 'none',
  fontSize: '14px',
  display: 'flex',
  alignItems: 'center',
  transition: 'color 0.2s',
  whiteSpace: 'nowrap',
  '&:hover': {
    color: 'white',
  },
  [theme.breakpoints.down('sm')]: {
    fontSize: '12px',
  },
}));
