'use client';

import { styled } from '@mui/material';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icon';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) => {
  const pages = generatePageNumbers(currentPage, totalPages);

  return (
    <Container role="navigation" aria-label="ページネーション">
      {/* 前へボタン */}
      <PaginationButton
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        aria-label="前のページ"
      >
        <ChevronLeftIcon />
      </PaginationButton>

      {/* ページ番号 */}
      {pages.map((page, index) => {
        if (page === '...') {
          // エリプシスの前後のページ番号を使用して一意なキーを生成
          const prevPage = pages[index - 1];
          const nextPage = pages[index + 1];
          const ellipsisKey = `ellipsis-${prevPage}-${nextPage}`;
          return <EllipsisSpan key={ellipsisKey}>...</EllipsisSpan>;
        }

        const pageNum = Number(page);
        return (
          <PaginationButton
            key={pageNum}
            onClick={() => onPageChange(pageNum)}
            isActive={currentPage === pageNum}
            aria-label={`ページ${pageNum}`}
            aria-current={currentPage === pageNum ? 'page' : undefined}
          >
            {pageNum}
          </PaginationButton>
        );
      })}

      {/* 次へボタン */}
      <PaginationButton
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        aria-label="次のページ"
      >
        <ChevronRightIcon />
      </PaginationButton>
    </Container>
  );
};

export default Pagination;

// ページ番号生成ロジック
const generatePageNumbers = (
  currentPage: number,
  totalPages: number
): (number | string)[] => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, '...', totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      '...',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    '...',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    '...',
    totalPages,
  ];
};

// Styled Components

const Container = styled('nav')(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(4, 0),
}));

const PaginationButton = styled('button', {
  shouldForwardProp: (prop) => prop !== 'isActive',
})<{ isActive?: boolean }>(({ theme, isActive }) => ({
  minWidth: '40px',
  height: '40px',
  padding: `0 ${theme.spacing(1.5)}`,
  backgroundColor: isActive ? theme.palette.primary.main : 'white',
  border: `1px solid ${isActive ? theme.palette.primary.main : theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body2, // theme.typographyを使用（14px）
  fontWeight: 500,
  color: isActive ? 'white' : theme.palette.text.secondary,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',

  '&:hover:not(:disabled)': {
    backgroundColor: isActive
      ? theme.palette.primary.dark
      : theme.palette.grey[50],
    borderColor: isActive
      ? theme.palette.primary.dark
      : theme.palette.primary.main,
    color: isActive ? 'white' : theme.palette.primary.main,
  },

  '&:disabled': {
    opacity: 0.4,
    cursor: 'not-allowed',
  },
}));

const EllipsisSpan = styled('span')(({ theme }) => ({
  width: '40px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.grey[400],
}));
