// The assignment seed for scripts/ops-manual.mjs: checking
// private/ops-manual/assignments.json against the content, and the SQL that
// assignments-push sends. Kept apart from the script so tests can import it
// (the script runs its command on import). Contract: src/lib/opsManual/README.md.

import { validateAssignment, assignableTasks } from "../src/lib/opsManual/schema.js";

/**
 * assignments.json: a JSON array of assignments without ids (README,
 * "Assignments"). Each is checked against the content with the server's rules.
 * An optional employee_id (a time clock employee's uuid) makes it a task for
 * that coordinator only; whether they are one is not checked here (the
 * database refuses an id that does not exist).
 * @returns {{ ok: boolean, assignments: object[], errors: string[] }}
 */
export function checkAssignments(list, doc) {
  const errors = [];
  const assignments = [];
  if (!Array.isArray(list)) return { ok: false, assignments, errors: ["assignments: must be a JSON array"] };
  if (list.length > 300) errors.push(`assignments: ${list.length} given, the limit is 300 per slug`);
  const tasks = assignableTasks(doc);
  list.forEach((a, i) => {
    if (a && typeof a === "object" && "id" in a) errors.push(`assignments[${i}].id: leave ids out, the database makes them`);
    const v = validateAssignment(a, doc);
    for (const e of v.errors) errors.push(`assignments[${i}].${e}`);
    if (v.ok) {
      if (v.assignment.task_id && !tasks.has(v.assignment.task_id)) {
        errors.push(`assignments[${i}].task_id: "${v.assignment.task_id}" is not an assignable task in content.json`);
      }
      assignments.push(v.assignment);
    }
  });
  return { ok: errors.length === 0, assignments, errors };
}

const COLUMNS = "task_id, text, shift, repeat, on_date, weekdays, starts_on, ends_on, skip_dates, at_time, note, employee_id";

/**
 * One statement for assignments-push. Without force it inserts only when the
 * slug has no assignments (answering inserted 0 otherwise); with force it
 * first deletes the slug's assignments. created_at keeps the file's order.
 * The list must come from checkAssignments (already normalised).
 */
export function assignmentsPushSql(slug, assignments, force) {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) throw new Error(`bad slug ${slug}`);
  const enc = Buffer.from(JSON.stringify(assignments), "utf8").toString("base64");
  return `
    with
    src as (
      select x.*, e.ord
      from jsonb_array_elements(convert_from(decode('${enc}', 'base64'), 'utf8')::jsonb) with ordinality e(value, ord)
      cross join lateral jsonb_to_record(e.value) as x(
        task_id text, text text, shift text, repeat text, on_date date, weekdays smallint[],
        starts_on date, ends_on date, skip_dates date[], at_time time, note text, employee_id uuid)
    ),
    gone as (
      delete from public.studio_ops_assignments where slug = '${slug}' and ${force ? "true" : "false"}
      returning id
    ),
    ins as (
      insert into public.studio_ops_assignments
        (slug, ${COLUMNS}, created_at, updated_at, updated_by, updated_by_name)
      select '${slug}', ${COLUMNS.split(", ").map((c) => (c === "skip_dates" ? "coalesce(skip_dates, '{}')" : c)).join(", ")},
             now() + (ord * interval '1 microsecond'), now(), null, 'ops-manual script'
      from src
      where ${force ? "true" : `not exists (select 1 from public.studio_ops_assignments a where a.slug = '${slug}')`}
      order by ord
      returning repeat
    )
    select
      (select count(*) from gone)::int as deleted,
      (select count(*) from ins)::int as inserted,
      (select count(*) from ins where repeat = 'once')::int as once,
      (select count(*) from ins where repeat = 'weekly')::int as weekly,
      (select count(*) from ins where repeat = 'daily')::int as daily;`;
}
