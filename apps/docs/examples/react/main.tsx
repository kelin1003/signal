import '@signal/ui/styles.css';
import '@signal/ui/folio.css';
import './page.css';
import { Button, Notice, Status } from '@signal/react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

function Site() {
  const [checked, setChecked] = useState(false);
  return (
    <main className="sg-card">
      <h1>North 07 <Status state="stale">Stale</Status></h1>
      <Notice state="stale">No reading since 10:05 UTC.</Notice>
      <p><Button variant="primary" onClick={() => setChecked(true)}>Check the feed</Button></p>
      <p role="status">{checked && 'The feed sent no new reading.'}</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Site />);
