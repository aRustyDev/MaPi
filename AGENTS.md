# MaPi repository instructions

Paths in this file are relative to the repository root. Follow these conventions for new work. When moving existing files, update their callers and links in the same change.

## Load context for the task

1. Start with this file. Before working in a directory, check for `AGENTS.md` files along its path from the repo root and read them from broadest to most specific. Do this for each affected subtree. Codex loads its startup instruction chain through the starting working directory, so read deeper instructions explicitly when working from the repo root. [Codex instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
2. Find the relevant plan, skill, chapter, report, or recipe using the paths below. Read the matching file or section and follow links needed for the task. Start with `README.md` for the repo's current entry points or setup commands.
3. If the task expands into another subtree or changes the operation being run, load the instructions and references for that scope before continuing.

## Sources of truth

- To establish current MaPi behavior, follow the caller to the entry point, effective config, implementation, and relevant tests at the revision under review. Read plans for intended work, runbooks for operating steps, and reports for observations at their recorded revision and environment. If those sources disagree, verify the behavior through the current code path and a targeted check.
- For a Nextgen parity claim, read the upstream implementation and relevant contract at the commit pinned by the owning build script. Use [`scripts/build.sh`](scripts/build.sh) for the core Worker build. Compare that behavior with MaPi's adapter and the tests that exercise the same operation. Use the [parity inventory](docs/parity-inventory.md) to find coverage and cite the pinned commit and relevant test when recording a parity result.

## Environment scope

- Before running a Worker test, experiment, or operational command, trace the recipe or harness to its actual target, such as local workerd, hosted staging, or recovery. Read the selected Wrangler config and environment, check URL or environment-variable overrides, and identify the fixture, local persistence path, or hosted storage namespace the command will use. For recovery, read the [current recovery instructions](README.md#recovery-and-rollback) before using a rehearsal report as reference.
- Record the tested revision, target, and data scope with validation results. Include the config path and selected environment when Wrangler is involved. Use variable names and sanitized fixture identifiers in logs, reports, and shared context. Keep credential values and private data out of those records.

## Worktrees and handoffs

- Before editing or staging, confirm the task worktree root and HEAD with `git rev-parse --show-toplevel HEAD`. Use `git status --short --branch` and `git diff --cached` to check the branch or detached state and existing changes. Keep edits and staging in the designated worktree and preserve existing changes in other checkouts. Stage task files explicitly and review the staged diff before committing.
- For a multi-step handoff, record the worktree and branch or detached revision, the last verified commit, any uncommitted changes covered by validation, the checks and their results, and the next unresolved step. Keep this record in the active plan when one exists.
- On resume, read the handoff and applicable instructions. Compare the recorded worktree, revision, and pending changes with the current Git state. Inspect any differences that affect the task and recheck the affected work before relying on earlier results.

## `AGENTS.md` files

- Put a new nested `AGENTS.md` in the smallest directory that contains all the work its instructions govern. Add one when that subtree has standing rules worth loading before work, such as local build and test commands, generated-file boundaries, or invariants. Link to the relevant docs or skill for details and let parent instructions supply the shared rules.
- Update `./AGENTS.md` when a durable repository-wide convention, canonical path, or context-loading rule changes. Make the update alongside the change that makes it true and reconcile affected nested instructions. Keep task status in plans, evidence in reports, and repeatable procedures in skills or recipes. Re-read the affected instructions if they change during the current task.

## Docs, diagrams, and reports

- Keep documentation under `docs/`. Use the mdBook layout for new chapters, with `docs/book.toml` as the book config, `docs/src/` as the chapter source, and `docs/src/SUMMARY.md` as the table of contents. Use topic directories, descriptive chapter titles, and relative links. Update `SUMMARY.md` when adding, moving, or renaming a chapter once the book is set up. [mdBook configuration](https://rust-lang.github.io/mdBook/format/configuration/general.html) · [Chapter navigation](https://rust-lang.github.io/mdBook/format/summary.html)
- Put diagram sources and any rendered assets used by chapters under `docs/src/diagrams/<topic>/`. Link to them from the chapter that explains the system or workflow. Read that chapter and its relevant diagram before changing or describing the depicted behavior.
- Put reports under `docs/`, using `docs/src/reports/` for new reports. Record the question or scope, revision and environment, checks performed, results and evidence, and remaining gaps. Link each report from its plan next to the milestone or decision it supports. Keep checked-in evidence free of secrets and sensitive data.
- Start at `docs/src/SUMMARY.md` when present. Read the relevant chapter for expected behavior or operational steps and the plan-linked report for prior results. Search `docs/` by topic for existing material outside the book.

## Plans

- Keep active plans in `.agents/plans/<phase-or-workstream>/`. Look there before starting multi-step work. Update the applicable plan or create one when the work needs tracked milestones, decisions, or a handoff. Record the goal, scope, ordered milestones, dependencies, validation or exit criteria, status, and links to the resulting reports under `docs/`.
- When resuming work, read the relevant plan and the report sections needed to verify its status. Update the plan when a milestone closes or the work changes direction.
- Move completed, superseded, or abandoned plans to `.agents/plans/.archive/`, preserving their path below `.agents/plans/`. Record the final disposition, any follow-ups, and the evidence links before archiving. Fix affected incoming and outgoing links. Consult the archive when tracing a prior decision, locating evidence, or reviving work.

## Skills

- Put reusable agent workflows in `.agents/skills/<name>/SKILL.md`. Give each skill YAML front matter with a `name` and a `description` that states when to use it. Include prerequisites, steps, and how to verify the result. Keep supporting material beside the skill and link to it from `SKILL.md`.
- Select a skill when the user names it or the task matches its description. Check the skill list first. Open the repo's `SKILL.md` directly if the tool does not advertise it, then load only the references needed for the current step. [Skill structure and discovery](https://learn.chatgpt.com/docs/build-skills)

## Justfiles and modules

Prefer `.justfile`. Put recipes in the module that owns the task and call existing package scripts or tools from recipes. Expose shared entry points through explicit `mod` paths in the parent justfile. For example, the root can use `mod docs 'docs/.justfile'`. [Just modules](https://just.systems/man/en/modules.html)

| Path | Recipes |
| --- | --- |
| `./.justfile` | Repository-wide tasks and module wiring |
| `./docs/.justfile` | Build or serve the book and check documentation |
| `./src/.justfile` | Tasks that span source packages and module wiring for source subtrees |
| `./src/**/.justfile` | Build, test, run, or deploy a specific Worker, experiment, or source package |
| `./scripts/.justfile` | Shared tooling, fixtures, and maintenance tasks owned by `scripts/` |
| `./.agents/.justfile` | Repeatable maintenance of plans and skills |

Before running or editing a task, start with the relevant `.justfile` or use `just --list` where a justfile exists. Follow the `mod` declarations to the recipe and inspect its working directory, arguments, and delegated commands. Use the module-qualified recipe from the root or `just -f <path-to-.justfile> <recipe>` to select the file explicitly. Use the existing package scripts or documented commands in areas without a justfile.

## Experiments

Put each experiment in `src/experiments/<name>/` with its code, harnesses, fixtures, and a short `README.md`. Record the hypothesis, prerequisites, reproduction commands, and expected outputs there. Put durable findings in a report under `docs/` and link it from the experiment README and the relevant plan. When reproducing or extending an experiment, read its README and linked findings first. Look in the existing `experiments/` tree and `scripts/` for earlier work on the same question.

## Worker code

Put new application and service Worker code under `src/workers/<worker>/`. Keep the entry point, Worker-specific modules, Durable Object classes, and tests with the Worker that owns them. Put Worker code used solely for an experiment with that experiment. Before editing a Worker, find its actual entry point and build command and inspect its relevant binding definitions and tests. The existing `worker/` tree contains active entry points referenced by current configs.

## Wrangler configuration

- To find the effective config, start at the owning recipe, `package.json` script, or test harness. Follow its `--config` and `--env` arguments, or the config discovery path for commands that use defaults. Existing configs live at the repo root and under `scripts/`. Read the selected file and environment before editing the Worker or running the command.
- Prefer `wrangler.jsonc` for new configs. Make the config path and any named environment explicit in new recipes and scripts. Keep local fixture configs with their harnesses. Define bindings and non-secret variables for each named environment that needs them. Supply secrets through the existing secret workflow. [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) · [Environments and inheritance](https://developers.cloudflare.com/workers/wrangler/environments/)
- Before moving or consolidating a config, trace its callers and verify its Worker name, build and asset paths, routes, bindings, secret-file lookup, and Durable Object migration history. Preserve deployment and storage identity during file moves. Update the callers together and verify with the existing local checks and, for deployable Workers, a Wrangler dry run using the selected config and environment.
