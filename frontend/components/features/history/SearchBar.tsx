'use client';

import { styled } from '@mui/material';
import { useState } from 'react';

interface SearchBarProps {
  onSearchChange: (value: string) => void;
}

const SearchBar = ({ onSearchChange }: SearchBarProps) => {
  const [searchValue, setSearchValue] = useState('');

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    onSearchChange(value);
  };

  return (
    <Container data-testid="search-bar">
      <SearchBox>
        <SearchIcon>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            />
          </svg>
        </SearchIcon>
        <SearchInput
          type="text"
          placeholder="タイトルで検索..."
          aria-label="履歴を検索"
          value={searchValue}
          onChange={handleSearchChange}
        />
      </SearchBox>
    </Container>
  );
};

export default SearchBar;

// Styled Components

const Container = styled('div')(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: '16px',
  padding: theme.spacing(2, 2.5),
  boxShadow: theme.shadows[1],
  marginBottom: theme.spacing(1.5),

  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.5, 2),
  },
}));

const SearchBox = styled('div')({
  position: 'relative',
  width: '100%',
});

const SearchIcon = styled('div')(({ theme }) => ({
  position: 'absolute',
  left: theme.spacing(2),
  top: '50%',
  transform: 'translateY(-50%)',
  color: theme.palette.grey[400],
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
}));

const SearchInput = styled('input')(({ theme }) => ({
  width: '100%',
  height: '40px',
  padding: `0 ${theme.spacing(2)} 0 ${theme.spacing(6)}`,
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  transition: 'all 0.2s ease',

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
    boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
  },

  '&::placeholder': {
    color: theme.palette.grey[400],
  },
}));
