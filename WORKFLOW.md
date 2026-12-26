# Spec-driven workflow

```text
idea -> spec -> change plan -> build -> verify -> publish
          ^                                |
          +---- learned something new -----+
```

1. **Spec.** Describe the behaviour a visitor or author gets, as numbered requirements such as
   `EXP-03`. Say what and why, not how.
2. **Accept.** The maintainer changes the status from Draft to Accepted. Code for a Draft spec
   is a throwaway prototype and lives in `.cache/` or on a prototype branch. The first version of the site is
   an exception, see D-08 in [decisions](specs/decisions.md).
3. **Change.** Create `changes/YYYY-MM-DD-<slug>/plan.md` with a `Status:` line, the requirement
   IDs it covers, the tasks and how each one is verified.
4. **Build.** Work through the tasks. If a requirement turns out wrong, change the spec first.
5. **Verify.** Record the evidence for each requirement ID in the same `plan.md`: a command and
   its result, or a screenshot on phone and desktop. "Looks fine" is not evidence.
6. **Close.** Set the change to `Status: Done`.

## Statuses

- Spec: `Draft`, `Accepted`, `Retired`
- Change: `Planned`, `Active`, `Done`, `Dropped`

## Rules

- Requirement IDs are never reused or renumbered. A removed one stays, marked `(retired)`.
- Open questions live in [decisions](specs/decisions.md), not scattered through specs.
- A small fix that changes no requirement needs no change folder.
