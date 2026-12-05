# Requirements Analysis Questions

Answer each question by filling in the letter after `[Answer]:`. Add a short note after the letter if you want.

## Q1. [Developer] How the LLM adjustment is plugged in

The tool has no dependencies, makes no network calls and runs synchronously today. The adjustment must stay optional. Which way should it get a stage's adjustment?

A. Adjustments file: a separate step (for example Kiro, through the skill) reads each stage's artifact and writes a JSON file of per-stage multipliers; the tool only reads that file (`--adjust-file <path>`, default `aidlc/stage-credits-adjustments.json`). No network, no new code path in the tool that calls an LLM.
B. External command: the tool runs a command you configure once per stage (for example `--adjust-command`), sends it the artifact on stdin, and reads a multiplier back. The command can call any LLM.
C. Built-in API call: the tool calls an LLM API itself (for example Amazon Bedrock or Anthropic) with Node's built-in `fetch` and a key from an environment variable. No new package, but the tool makes network calls and has to become asynchronous.
D. JavaScript plugin: the tool loads a module you name (`--adjust-module <path>`) that exports an adjustment function.
X. Other (please specify)

[Answer]: A

## Q2. [Product manager] How far the adjustment may move the rate-table figure

The adjustment is anchored to the rate-table hours. Without ground truth, a wrong LLM reading could swing the estimate a lot. What should be allowed?

A. A multiplier only, clamped to 0.5 to 2.0 (half to double the rate-table figure)
B. A multiplier only, clamped to 0.25 to 4.0
C. A multiplier only, with no limit (any positive number)
D. A multiplier, or an absolute override in hours, both without limit
X. Other (please specify)

[Answer]: B

## Q3. [Developer] What counts as a stage's artifact

The request mentions a diff for code-generation and build-and-test, documents for requirements and design stages, and pipeline configs for the pipeline stages. Which sources should the tool read?

A. Only the files in the stage's own folder in the intent record (`<intent>/<phase>/<stage>/`). For code stages, this means the plan and summary documents, not the code itself.
B. The stage's folder, plus, for code-generation and build-and-test, the git changes committed during the stage's time window.
C. The stage's folder, plus the git changes committed during the window, for every stage.
X. Other (please specify)

[Answer]: C

## Q4. [Product manager] Where both figures are kept

You asked to log the rate-table and adjusted figures for every stage from day one, without changing the export v3 format. Note: `combine` recomputes manual hours from the rate table, so it cannot show adjusted figures unless they travel in the export file. Where should both figures appear?

A. On screen only: the report gets an extra adjusted-hours column; export and combine stay on the rate-table figure.
B. On screen, plus a local log file in the project (for example `aidlc/stage-credits-adjust-log.jsonl`) that holds, per run, the intent, stage, rate-table hours, multiplier and adjusted hours. Hours only, no names, credits, prompts or paths. Export and combine stay unchanged.
C. On screen, plus a new export v4 that carries the adjusted hours, so `combine` can show them. This changes the export format, which you put out of scope.
X. Other (please specify)

[Answer]: C
