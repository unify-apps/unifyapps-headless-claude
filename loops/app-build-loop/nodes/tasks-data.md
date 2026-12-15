# tasks: the data lines

Read before you write a page task that reads or writes data. Its builder gets the data path in a few plain
lines, one `Data:` line per list, control, computed value or action, in these shapes:

- A list: `Data: <source> fetches <Object> rows (<the fields shown>) when the page opens; <table> shows them.`
- A filter: `Data: <control> sets a page variable; <source>'s filter reads it, so <table> reloads. Its option
  values are <field>'s stored values (<codes>), shown by their labels.` The codes come from the object. The
  filter is the source's own, on the server: never a page function that filters rows the page already has.
- A computed value (grouped, joined, summed): `Data: <source> fetches the rows; a page function (manual, run on
  <source>'s onSuccess) computes <what>; <block> shows it.`
- A count: `Data: <source> fetches the rows; a page function counts them`, or one `count_records` source per
  count.
- An action: `Data: <button> calls <automation> with <its inputs>; on success <what the person sees>.`
- A link: `Data: <block> opens <Page>`, with the record's id as its page input when it opens one record.

After the `Data:` lines, one check line, so the builder sees its own work with data before it reports. With
checks on (the `tasks` step), the run's checks test the rest after the build:
`Check: open the preview and see the real rows and values. <Object> has no rows: add up to 3, named
ZZ_LOOP_build_<page>_<n>, and list each in notes as test row: <object id> <record id> <name>.`
With checks off (the `draft` step), nothing checks the page after its builder, so its check stays light:
`Check: light. Read the page back, run its best practice score and builder gate, then open the preview once at
1440 and see the real rows and values. No other width, and no clicking through filters, states or empty states.
<Object> has no rows: add up to 3, named ZZ_LOOP_build_<page>_<n>, and list each in notes as test row: <object
id> <record id> <name>.` Then add to
`R/<piece>/spec.md` § Assumptions, once: `Check this: a page builder may add up to 3 ZZ_LOOP_build_ rows to an
empty object to see its page with data; the cleanup asks before it deletes them.`

Name the technique only in these shapes; the builder's skills and rules hold the rest, and why. A sample row or object never goes
inside `{{ }}` in a body: the builder writes real bindings.
