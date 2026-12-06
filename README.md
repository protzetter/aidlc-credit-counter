# aidlc-credit-counter

> **Disclaimer:** This is ongoing research and part of a personal project. It is not an official Kiro or AI-DLC product. Figures, estimates and behavior may change or be wrong, so treat the output as indicative only.

A small Kiro skill and CLI that reports how many Kiro credits each AI-DLC stage used. It reads Kiro's own session records and the AI-DLC audit trail, and attributes credits to stages by timestamp. No dependencies, Node 22 or newer.

The tool lives in [`aidlc-stage-credits/`](aidlc-stage-credits/README.md). This repository was built with AI-DLC, so it also holds the workflow record in `aidlc/`.

## Install

### Prerequisites

- Node.js 22 or newer (`node --version` to check)
- Kiro, with at least one session in the project you want to measure
- A project that uses AI-DLC (it needs an `aidlc/` folder with an audit trail)

There are no dependencies to install.

### 1. Get the code

```
git clone https://github.com/protzetter/aidlc-credit-counter.git
cd aidlc-credit-counter
```

### 2. Pick one way to run it

Option A: install the command globally. The package is private, so install from the folder, not from the npm registry.

```
npm install -g ./aidlc-stage-credits
aidlc-stage-credits --help
```

Option B: run it without installing.

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --help
```

Option C: copy it into the project you want to measure, so the Kiro skill can find it. From that project's root:

```
cp -R /path/to/aidlc-credit-counter/aidlc-stage-credits ./aidlc-stage-credits
```

The tool finds the project root by walking up from where you run it until it finds an `aidlc/` folder, so run it from anywhere inside the measured project.

### 3. Add the Kiro skill (optional)

`aidlc-stage-credits/SKILL.md` lets Kiro run the report at each stage gate. Copy the folder into your project's skills directory:

```
mkdir -p .kiro/skills
cp -R aidlc-stage-credits .kiro/skills/aidlc-stage-credits
```

`SKILL.md` calls `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs`, or `aidlc-stage-credits` when the command is installed globally (Option A). With Option A, the global command is the simplest setup for the skill.

### Update and uninstall

```
git pull
npm install -g ./aidlc-stage-credits    # reinstall to update
npm uninstall -g aidlc-stage-credits    # remove
```

## Quick start

From inside a project that uses AI-DLC:

```
aidlc-stage-credits
```

or, if you did not install it globally:

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs
```

## Commands

| Command | What it does |
|---------|--------------|
| `aidlc-stage-credits [report]` | Prints credits per stage for the active intent. Writes nothing. |
| `aidlc-stage-credits export <file.json\|file.csv>` | Prints the table and writes your figures to a file. |
| `aidlc-stage-credits combine <file>...` | Merges exports from several people into a team report. |
| `aidlc-stage-credits artifacts` | Lists, per stage, the files, changed files and commits an assistant can judge. Read-only. |
| `aidlc-stage-credits adjust` | Works out a multiplier per stage with an assistant program and writes the adjustments file. Only with `--yes`. |

See the [package README](aidlc-stage-credits/README.md) for options, export format, exit codes and known limits.

## Adjust the hours estimate (`adjust`)

`adjust` refines the hours-saved estimate by asking an assistant program for one multiplier per stage (0.25 to 4.0) and writing them to `aidlc/stage-credits-adjustments.json`. It is the only command that starts a program or sends anything (stage names, rate-table hours, file names, counts and commit hashes; never file contents), and it does nothing until you add `--yes`.

```
aidlc-stage-credits adjust --assistant 'claude -p'          # preview, sends nothing
aidlc-stage-credits adjust --assistant 'claude -p' --yes    # run it
aidlc-stage-credits                                         # see adj manual h / adj saved h
```

With Kiro CLI, use its non-interactive chat mode as the assistant. It takes the prompt as a positional argument (`kiro-cli chat --no-interactive "your prompt here"`):

```
aidlc-stage-credits adjust --assistant 'kiro-cli chat --no-interactive' --yes
```

The assistant must read a prompt on standard input and answer once on standard output, so use its non-interactive flag. Options, reply format and exit codes are in the [package README](aidlc-stage-credits/README.md#the-adjust-command).

## COCOMO II baseline (`cocomo h`)

`report` also shows `cocomo h`, an independent COCOMO II.2000 estimate computed from the lines Kiro wrote. It is for comparison only and does not change the headline or the saved-hours figures. The figure is on the subtotal and TOTAL rows and covers the stages that wrote lines (the others show `n/a`). Formula, defaults, overrides and limits are in the [package README](aidlc-stage-credits/README.md#cocomo-ii-baseline-cocomo-h).

## Repository layout

```
aidlc-stage-credits/   the tool: bin/, src/, test/, SKILL.md
aidlc/                 AI-DLC workflow record (decisions, reviews, audit)
.github/workflows/     test.yml (tests on push and PR), release.yml (tagged releases)
OUTCOMES.md            summary of what the AI-DLC run delivered
AGENTS.md              AI-DLC onboarding for agents
```

## Tests

```
cd aidlc-stage-credits
npm test
```

## Releases

Pushing a tag like `v1.0.0` runs the tests, checks that the tag matches the `package.json` version, and, after a reviewer approves the `release` environment, publishes a packed tarball as a GitHub release.

## Limits

The tool depends on Kiro's session file format, which is not a documented interface. Credits outside a stage window show on an "outside a stage" line. More in the [package README](aidlc-stage-credits/README.md#known-limits).

## License

See [LICENSE](LICENSE).
