// The object build loop's report: one row per plan task with its status and its proof, for report.xlsx and
// report.md, and the steps to repeat the change on another tenant. Pure: the CLI reads the plan and the
// evidence and writes the files.

// The statuses a proof can end in. Read-check only: running it would send outside the tenant, so its saved
// version is read back instead. Parked: its draft holds someone else's unreleased work, so it is left alone.
export const PROOF_STATUSES = Object.freeze(['pass', 'fail', 'read-check', 'parked']);

const lower = (value) => String(value ?? '').trim().toLowerCase();

/** Pure: the evidence that proves a task: by the entity's id, the id its builder reported, or its name. */
export function evidenceFor(task, evidence) {
  const ids = [task.entity?.id, task.entity?.objectId, task.result?.ids?.entity].filter(Boolean).map(lower);
  const names = [task.entity?.name, task.entity?.object].filter(Boolean).map(lower);
  return evidence.filter((item) => ids.includes(lower(item.object ?? item.id)) || names.includes(lower(item.objectName ?? item.name)));
}

/** Pure: one report row per task: kind, name, id, task status, proof status, the proof's line, version. */
export function reportRows(tasks, evidence) {
  return tasks.map((task) => {
    const proofs = evidenceFor(task, evidence).filter((item) => kindMatches(task.kind, item));
    const failed = proofs.find((item) => item.ok === false || item.status === 'fail');
    const status = !proofs.length ? (task.status === 'done' ? 'no proof' : task.status ?? 'open')
      : failed ? 'fail' : proofs.find((item) => item.status && item.status !== 'pass')?.status ?? 'pass';
    return {
      kind: task.kind,
      name: task.entity?.name ?? task.id,
      id: task.result?.ids?.entity ?? task.entity?.id ?? '',
      task: task.status ?? '',
      status,
      evidence: proofs.map((item) => item.line).filter(Boolean).join(' · '),
      version: proofs.map((item) => item.version ?? item.deployedVersion).find((value) => value != null) ?? '',
    };
  });
}

// Which evidence file proves which task kind: an object its diff, rows their compare or count, an automation
// or its deploy its test run, a page bind its data source read, a user's value its read-back.
function kindMatches(kind, item) {
  const file = item.file ?? '';
  if (kind === 'object') return file.startsWith('object-');
  if (kind === 'record') return file.startsWith('rows-');
  if (kind === 'automation' || kind === 'deploy' || kind === 'automation-shell') return file.startsWith('automation-');
  if (kind === 'page-bind') return file.startsWith('page-');
  if (kind === 'code-app') return file.startsWith('code-app-');
  if (kind === 'governance') return file.startsWith('user-');
  return false;
}

export const REPORT_COLUMNS = Object.freeze(['Kind', 'Name', 'Id', 'Task', 'Proof', 'Evidence', 'Version']);

/** Pure: the rows as the xlsx writer takes them, one array per row, in REPORT_COLUMNS order. */
export const sheetRows = (rows) => rows.map((row) => [row.kind, row.name, row.id, row.task, row.status, row.evidence, String(row.version)]);

/** Pure: report.md: a count line, then the table. */
export function reportMarkdown(rows, { title }) {
  const passed = rows.filter((row) => ['pass', 'read-check'].includes(row.status)).length;
  const lines = [`# ${title}`, '', `${passed} of ${rows.length} items proven.`, '',
    `| ${REPORT_COLUMNS.join(' | ')} |`, `|${REPORT_COLUMNS.map(() => '---').join('|')}|`,
    ...sheetRows(rows).map((cells) => `| ${cells.map((cell) => String(cell).replace(/\|/gu, '\\|')).join(' | ')} |`), ''];
  return lines.join('\n');
}

/** Pure: other-tenant.md: the steps to repeat the run's changes on another tenant by hand. */
export function otherTenantSteps(rows, { title }) {
  const objects = rows.filter((row) => row.kind === 'object');
  const data = rows.filter((row) => row.kind === 'record');
  const rest = rows.filter((row) => !['object', 'record'].includes(row.kind));
  return [`# Repeat on another tenant: ${title}`, '',
    'One folder works on one tenant, so these changes were made here only. To repeat them:', '',
    '1. Open a folder for the other tenant and run /ua:setup there.',
    `2. Move the object changes with a changeset (ua:changeset-manager): ${objects.map((row) => row.name).join(', ') || 'none'}. A changeset carries the schema, not the rows.`,
    `3. Load or fix the rows there with /ua:build-loop and the same source files: ${data.map((row) => row.name).join(', ') || 'none'}.`,
    `4. Repoint what uses them, the same way: ${rest.map((row) => `${row.kind} ${row.name}`).join(', ') || 'nothing'}.`,
    '5. Prove each item there as this run did (report.md lists each check).', ''].join('\n');
}
