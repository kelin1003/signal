import { code } from './foundations.mjs';

export const patterns = [
  {
    slug: 'documentation-interfaces',
    title: 'Documentation interfaces',
    summary: 'Help readers find a page, reveal guidance and copy a working example.',
    body: `<h2>Keep the current page visible</h2>
      <p>Use <code>sg-app-nav</code> with <code>data-layout="inline"</code> for primary destinations. Mark one link per side navigation with <code>aria-current="page"</code>. On small screens put the same list inside a native disclosure.</p>
      <p>Use a segmented <code>sg-button-group</code> for related choices such as Light and Dark. Give each button a stable name and expose the active choice with <code>aria-pressed</code>.</p>
      <h2>Give each card one purpose</h2>
      <details class="sg-disclosure"><summary>When should the entire card be a link?</summary>
        <p>Use an anchor for one destination. Use a static container when the card contains other controls.</p></details>
      ${code('<a class="sg-card" href="./installation.html">Install Signal</a>')}
      <h2>Make copying optional</h2>
      <p>Keep code selectable inside <code>sg-code-block</code>. Reveal Copy only when scripting is available. Pass the code element to <code>copyText</code> and announce the result in a status region. If access is denied, the helper tries to select the source for manual copying.</p>
      <p><a href="./storybook/?path=/story/patterns-documentation--overview">Explore the patterns in Storybook →</a></p>`,
  },
  {
    slug: 'application-shell',
    title: 'Application shell',
    summary: 'Keep navigation, display preferences and the current destination predictable as people move between tasks.',
    body: `<h2>Give every screen a way back</h2>
      <p>Use a single header with a skip link, a product link, labelled navigation and one current page. Keep task actions in the main content. Keep the order of destinations stable across hosts.</p>
      <h2>Keyboard and small screens</h2>
      <p>Tab to the navigation disclosure. Enter or Space toggles it. Escape closes it and restores focus. Without JavaScript, leave the links expanded. Hide navigation in print.</p>
      <h2>Preserve context</h2>
      <p>Share the observation minute and display preferences through links. Label fixed records with their own preparation time. Keep receipts separate from telemetry.</p>
      <p><a href="./console/">Try Signal Operations →</a> · <a href="./storybook/?path=/story/patterns-application-shell--overview">Explore the shell in Storybook →</a></p>`,
  },
  {
    slug: 'alarm-management',
    title: 'Alarm management',
    summary: 'Help a shift decide what needs attention, who has seen it and what evidence would clear it.',
    body: `<h2>Keep three questions separate</h2>
      <ul>
        <li><strong>How urgent is the alarm?</strong> Give priority a text label and a stable position in the queue.</li>
        <li><strong>Who has seen it?</strong> Record the operator and time when they acknowledge it.</li>
        <li><strong>Has the condition ended?</strong> Only clear the alarm when the recovery rule is satisfied.</li>
      </ul>
      <h2>After acknowledgement</h2>
      <p>For North 07 at 10:05 UTC, the receipt changes to “Acknowledged” while the latency warning stays open. Keep the evidence and next check visible. Disable duplicate acknowledgement.</p>
      <p>If the active filter removes the acknowledged alarm, announce the outcome once and focus the queue heading. Never direct the next keystroke to an action on a different alarm.</p>
      <h2>Try the workflow</h2>
      <p>In the <a href="./alarms/">alarm workspace</a>, filter for unacknowledged alarms and acknowledge North 07. Open the shift handover. The record should still appear with its timestamp and next check. This simulation stores changes only during the replay.</p>`,
  },
  {
    slug: 'missing-and-stale-data',
    title: 'Missing and stale data',
    summary: 'Preserve the difference between a measured zero, a missing sample and a reading that can no longer establish current health.',
    body: `<h2>Choose the right representation</h2>
      <ul>
        <li><strong>Zero.</strong> Display 0 with the unit. Plot the observation on the baseline.</li>
        <li><strong>Missing.</strong> Keep the minute in the table, write “Missing” and interrupt the plotted line. Leave the unit off the missing cell.</li>
        <li><strong>Stale.</strong> Keep the last observed value and its timestamp. Replace the current health claim with an explicit freshness warning.</li>
      </ul>
      <h2>State the time boundary</h2>
      <p>North 07 reported 88 ms at 10:05 UTC. At 10:07 the sample is exactly two minutes old. At 10:08 it exceeds this simulation’s two-minute limit. A missing minute interrupts a run of observations but cannot clear an open incident.</p>
      <h2>Check the same evidence twice</h2>
      <p>Compare the <a href="./report/5.html">10:05 report</a> with the <a href="./report/8.html">10:08 report</a>. Both retain 88 ms and the original gap at 10:02. Only the later handover asks the operator to check the feed first.</p>`,
  },
  {
    slug: 'monitoring-dashboards',
    title: 'Monitoring dashboards',
    summary: 'Let operators move from a fleet count to individual evidence without losing their working context.',
    body: `<h2>Define what the totals count</h2>
      <p>Show site counts separately from incident counts. One site can have an open warning and a stale feed. At 10:08 North 07 contributes to both. Avoid a stacked chart or arithmetic total that assumes mutually exclusive groups.</p>
      <h2>Connect each number to a task</h2>
      <ul>
        <li>Make a filterable total a button with a visible selected state. Keep a passive metric as labelled text.</li>
        <li>Show the number of matching rows alongside the total. Keep the selected site’s name beside its chart.</li>
        <li>Use explicit time controls for a replay. If a product refreshes automatically, let the operator pause updates during an investigation.</li>
      </ul>
      <h2>Test a small screen</h2>
      <p>In the <a href="./console/?minute=8">stale console</a>, select Stale feeds, open North 07 and check the last reading. On a narrow screen only the table should scroll sideways. The overview and the evidence should fit the page.</p>`,
  },
  {
    slug: 'incident-investigation',
    title: 'Incident investigation',
    summary: 'Show the sequence that justified a warning and explain what still needs confirmation.',
    body: `<h2>Separate observation from decision</h2>
      <p>North 07 first exceeded 80 ms at 10:03. The warning opened at 10:04 after a second consecutive breach. Show both times so the first observation is never mistaken for the trigger.</p>
      <h2>Guide the next check</h2>
      <ol>
        <li>With fresh elevated readings, compare neighboring sites over the same period. Avoid attributing a cause to one series.</li>
        <li>When readings stop, preserve the open warning and check the monitoring feed first.</li>
        <li>At 10:09 a fresh 52 ms sample ends staleness. Wait for the next minute before declaring recovery.</li>
        <li>At 10:10 the 47 ms observation confirms recovery. Retain the opening and closure times in history.</li>
      </ol>
      <h2>Preserve the starting point</h2>
      <p>In the <a href="./console/">console</a>, filter to warnings and open the site with Enter. Advance through recovery and press Escape. If the site has left the filtered list, focus should return to the results heading.</p>`,
  },
  {
    slug: 'data-dense-tables',
    title: 'Data-dense tables',
    summary: 'Make repeated comparisons predictable by keeping units, sorting and keyboard behavior consistent.',
    body: `<h2>Start with a table</h2>
      <p>Use a caption, column headers and a meaningful row header. Put the inspection button inside the site header. Reserve a grid for tasks that actually require cell navigation or editing.</p>
      <h2>Sort the underlying value</h2>
      <ul>
        <li>Sort numbers before adding units or applying locale formatting. Otherwise “100 ms” may come before “9 ms”.</li>
        <li>Keep missing values last in either direction. A measured zero belongs in numeric order.</li>
        <li>Use a button in each sortable header. Apply <code>aria-sort</code> to the active column header alone and retain focus on the same button.</li>
      </ul>
      <h2>Use density selectively</h2>
      <p>In the <a href="./console/?density=compact">compact console</a>, sort by latency twice, then search for a site that does not exist. Preserve the search text and offer a clear action. Keep target sizes and focus indicators usable even when row padding shrinks.</p>`,
  },
  {
    slug: 'loading-error-permission-states',
    title: 'Loading, error and permission states',
    summary: 'Explain why a task is unavailable and offer an action that fits the cause.',
    body: `<h2>Choose a message by cause</h2>
      <ul>
        <li><a href="./alarms/?state=loading">Loading</a> means the answer is pending. Avoid showing zero alarms. Mark the updating region busy until results arrive.</li>
        <li><a href="./alarms/?state=error">Request failed</a> means the queue could not be retrieved. Offer Retry and retain filters for the restored results.</li>
        <li><a href="./alarms/?state=readonly">Read-only access</a> allows inspection. Keep the acknowledgement unavailable and explain who can perform it.</li>
        <li><strong>No matches</strong> means a successful query returned no matching records. Offer Clear instead of Retry.</li>
      </ul>
      <h2>Keep feedback close to the task</h2>
      <p>Place a persistent notice beside the affected region. Announce a change once through a status region. If a successful retry removes the button, move focus to the restored queue heading.</p>
      <h2>Scope the simulation</h2>
      <p>The workspace lets you switch examples manually. In a connected product, the service must enforce access for each request. A disabled control only communicates that restriction.</p>`,
  },
  {
    slug: 'shift-handovers',
    title: 'Shift handovers',
    summary: 'Give the incoming operator a timestamped record of open work, uncertain evidence and the next check.',
    body: `<h2>Capture the scope explicitly</h2>
      <p>Include the snapshot time, time zone and covered records. State whether filters affect the export. In the <a href="./alarms/">alarm workspace</a>, a search narrows the screen while the handover retains every alarm, including recent closures.</p>
      <h2>Write for the next operator</h2>
      <ul>
        <li>Identify the site and alarm, priority, opening time and acknowledgement.</li>
        <li>Pair the last observation with its own timestamp. Label stale evidence even if it still looks plausible.</li>
        <li>Include the next check and its reason. If an owner or deadline is unknown, leave it explicitly unassigned.</li>
      </ul>
      <h2>Check the exported record</h2>
      <p>Download the handover while North 07 is stale. Compare it with the <a href="./report/8.html">static minute report</a> with scripts disabled. Both should ask for a feed check. Use the <a href="./maintenance/">maintenance checklist</a> when the receiving shift needs scheduled tasks and holds.</p>`,
  },
];
