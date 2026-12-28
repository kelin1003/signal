import { SearchField } from '@signal/react';
import { useState } from 'react';

const sites = ['North 02', 'North 07', 'West 03'];

export default function Example() {
  const [query, setQuery] = useState('');
  const found = sites.filter(site => site.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <SearchField label="Site name" landmark="Site directory" name="q" onSearch={setQuery} />
      <p role="status">{found.length ? `${found.length} found: ${found.join(', ')}` : `No site matches "${query}".`}</p>
    </>
  );
}
