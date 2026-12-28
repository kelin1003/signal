import { IconButton } from '@signal/react';

export default function Example() {
  return (
    <IconButton label="Refresh readings" variant="quiet">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 11a8 8 0 1 0-2 7M20 4v7h-7" />
      </svg>
    </IconButton>
  );
}
