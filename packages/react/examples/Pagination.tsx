import { Pagination } from '@signal/react';
import { useState } from 'react';

const size = 25;
const count = 288;

export default function Example() {
  const [page, setPage] = useState(1);
  return (
    <>
      <Pagination label="Pages of events" page={page} pageCount={Math.ceil(count / size)} onPageChange={setPage} />
      <p role="status">Events {(page - 1) * size + 1} to {Math.min(page * size, count)} of {count}</p>
    </>
  );
}
