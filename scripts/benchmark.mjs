// Isolate the table helper and DOM update cost from the React console and network.
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { cpus, arch, platform, release } from 'node:os';
import { mkdir, writeFile } from 'node:fs/promises';

const server = await preview({preview:{host:'127.0.0.1', port:4175, strictPort:true}});
try {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: {width:1366,height:960} });
    await page.goto(server.resolvedUrls.local[0]);
    const samples = await page.evaluate(async () => {
      const {sortRows} = await import('./ui/index.js');
      const table = document.createElement('table');
      table.className = 'sg-table';
      document.body.replaceChildren(table);
      const rows = Array.from({length:100}, (_,i) => {
        const row = table.insertRow();
        const latency = (i * 73) % 101;
        row.insertCell().textContent = 'Site ' + i;
        row.insertCell().textContent = latency + ' ms';
        return {latency, row};
      });
      await document.fonts.ready;
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const durations = [];
      for (let i=0; i<35; i++) {
        const start = performance.now();
        const sorted = sortRows(rows, item => item.latency, i % 2 ? 'ascending' : 'descending');
        table.tBodies[0].replaceChildren(...sorted.map(item => item.row));
        await frame();
        await frame();
        if (i>=5) durations.push(+(performance.now()-start).toFixed(2));
      }
      return durations;
    });
    const virtual = await page.evaluate(async () => {
      const {bindVirtualRows} = await import('./ui/index.js');
      const scroll = document.createElement('div');
      scroll.className = 'sg-table-scroll';
      const table = document.createElement('table');
      table.className = 'sg-table';
      scroll.append(table);
      document.body.replaceChildren(scroll);
      const start = performance.now();
      bindVirtualRows(table, {
        rows: Array.from({length:10000}, (_,i) => i),
        render(value) {
          const row = document.createElement('tr');
          for (let i=0; i<6; i++) row.insertCell().textContent = 'Value ' + value;
          return row;
        },
      });
      void scroll.offsetHeight;
      const first = +(performance.now()-start).toFixed(2);
      const steps = [];
      for (let i=0; i<60; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        const begin = performance.now();
        scroll.scrollTop += 700;
        scroll.dispatchEvent(new Event('scroll'));
        void scroll.offsetHeight;
        steps.push(+(performance.now()-begin).toFixed(2));
      }
      steps.sort((a,b) => a-b);
      return {measurement:'10,000 synthetic rows with bindVirtualRows, script and layout without paint, ms', first, median:steps[30], p95:steps[56]};
    });
    const ordered = samples.toSorted((a,b) => a-b);
    const result = {
      environment: [platform(),release(),arch(),cpus()[0].model,'Chromium '+browser.version()],
      measurement: '100 synthetic rows, sort and reorder through two animation frames, ms',
      samples, median:(ordered[14]+ordered[15])/2, p95:ordered[28], virtual,
    };
    await mkdir('artifacts', {recursive:true});
    await writeFile('artifacts/benchmark.json', JSON.stringify(result,null,2));
    console.log(result);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
