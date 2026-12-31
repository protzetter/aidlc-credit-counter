# Entities

Design of the data the tool handles once Claude Code is a second usage source. It extends the current model (`{timestamp, credits}` usage records, stage windows, hours rows) described in `architecture.md` of the code knowledge base. Everything here is logical: no field names of the final code are fixed.

## Source of truth

```yaml
entities:
  - name: UsageSource
    description: One of the two tools whose usage the tool reads.
    attributes:
      - { name: id, type: enum, required: true, unique: true, allowed: [kiro, claude-code] }
      - { name: label, type: text, required: true, constraints: "Kiro or Claude Code, used in column headings and the explanation block" }
      - { name: root_folder, type: path, required: true, constraints: "Kiro: the Kiro sessions folder as today; Claude Code: the folder holding one subfolder per working folder" }
    relationships:
      - { to: UsageRecord, cardinality: "1..*", direction: owns }
      - { to: FileWrite, cardinality: "0..*", direction: owns }

  - name: UsageRecord
    description: One unit of usage read from a tool, with the time it happened.
    attributes:
      - { name: source, type: ref(UsageSource), required: true }
      - { name: time, type: instant, required: true, constraints: "epoch milliseconds, UTC" }
      - { name: session_id, type: text, required: true }
      - { name: record_id, type: text, required: false, constraints: "Claude Code: the message id, used to count a repeated record once. Kiro: none" }
      - { name: model, type: text, required: false, constraints: "Claude Code only; absent means unknown" }
      - { name: credits, type: decimal, required: false, constraints: "Kiro only; zero or more" }
      - { name: tokens, type: ref(TokenCounts), required: false, constraints: "Claude Code only" }
    constraints:
      - "exactly one of credits and tokens is present, by source"
      - "a record is counted once per (session_id, record_id)"

  - name: TokenCounts
    description: Token counts of one Claude Code record, by kind. A kind that the file does not give is unknown, not zero.
    attributes:
      - { name: input, type: count, required: false }
      - { name: output, type: count, required: false }
      - { name: cache_write_5m, type: count, required: false, constraints: "cache written with the 5 minute lifetime; when the file gives only one cache-write total, it is stored here" }
      - { name: cache_write_1h, type: count, required: false }
      - { name: cache_read, type: count, required: false }
    constraints:
      - "total = sum of the kinds that are known"
      - "a kind that is unknown makes the record count as incomplete (see BR1.6) but its other kinds still count"

  - name: FileWrite
    description: One file write or edit made by a tool in the project, used only for the COCOMO line count.
    attributes:
      - { name: source, type: ref(UsageSource), required: true }
      - { name: time, type: instant, required: true }
      - { name: path, type: path, required: true }
      - { name: added, type: count, required: true }
      - { name: removed, type: count, required: false }

  - name: ModelPrice
    description: The price of one model, per million tokens, for each token kind, in US dollars.
    attributes:
      - { name: model_prefix, type: text, required: true, unique: true, constraints: "matches every model id that starts with it; the longest matching prefix wins" }
      - { name: input, type: decimal, required: true, constraints: "zero or more, at most 6 decimals" }
      - { name: output, type: decimal, required: true }
      - { name: cache_write_5m, type: decimal, required: true }
      - { name: cache_write_1h, type: decimal, required: true }
      - { name: cache_read, type: decimal, required: true }
      - { name: origin, type: enum, required: true, allowed: [built-in, rates-file] }
    constraints:
      - "the built-in table carries one as-of date, shown in the explanation block"
      - "a rates-file entry replaces the built-in entry with the same prefix and adds the others"

  - name: StageUsage
    description: The usage of one tool in one stage of one intent, after attribution to the stage windows.
    attributes:
      - { name: intent, type: text, required: true }
      - { name: stage, type: text, required: true, constraints: "a stage slug or the line outside any stage" }
      - { name: source, type: ref(UsageSource), required: true }
      - { name: credits, type: decimal, required: false, constraints: "Kiro" }
      - { name: tokens_total, type: count, required: false, constraints: "Claude Code" }
      - { name: tokens_by_kind, type: ref(TokenCounts), required: false }
      - { name: dollars, type: money, required: false, constraints: "exact, in nano-dollars, rounded to cents only when shown; Claude Code only" }
      - { name: unpriced_records, type: count, required: true, constraints: "records whose model has no price" }
      - { name: incomplete_records, type: count, required: true, constraints: "records with an unknown token kind" }
      - { name: models, type: "list(ModelUsage)", required: false }
      - { name: cocomo_lines, type: count, required: false, constraints: "lines added by this tool's file writes; absent means n/a" }
    constraints:
      - "a tool with no record in the stage has no StageUsage, and shows n/a"

  - name: ModelUsage
    description: The part of a StageUsage that one model accounts for.
    attributes:
      - { name: model, type: text, required: true }
      - { name: tokens_total, type: count, required: true }
      - { name: dollars, type: money, required: false, constraints: "absent when the model has no price" }
      - { name: records, type: count, required: true }

  - name: IntentCost
    description: The totals of one intent across tools.
    attributes:
      - { name: kiro_credits, type: decimal, required: false }
      - { name: claude_tokens, type: count, required: false }
      - { name: claude_dollars, type: money, required: false }
      - { name: kiro_dollars, type: money, required: false, constraints: "kiro_credits times the credit cost" }
      - { name: grand_total_dollars, type: money, required: true }
      - { name: partial, type: boolean, required: true, constraints: "true when unpriced_records is more than zero" }
      - { name: unpriced_records, type: count, required: true }

  - name: ExportRow
    description: One stage row of an export file, format version 6.
    attributes:
      - { name: stage, type: text, required: true }
      - { name: credits, type: decimal, required: false, constraints: "as in version 5" }
      - { name: claude_tokens, type: count, required: false }
      - { name: claude_dollars, type: money, required: false }
      - { name: claude_unpriced_records, type: count, required: false }
      - { name: claude_models, type: "list(ModelUsage)", required: false, constraints: "JSON form only" }
    constraints:
      - "holds no paths, file names, line counts, commit hashes, session ids, project names or prompts"
    relationships:
      - { to: StageUsage, cardinality: "1..1", direction: derived-from }

  - name: PriceTableState
    description: The price table in effect for one run, for the explanation block.
    attributes:
      - { name: origin, type: enum, required: true, allowed: [built-in, rates-file, both] }
      - { name: as_of, type: date, required: true, constraints: "the built-in table's date" }
      - { name: credit_cost, type: decimal, required: true, constraints: "money.credit_cost or the default 0.02 US dollars" }
```

## Summary

The existing entities (stage windows, hours rows, rates, adjustments) do not change. The new ones are `UsageSource`, `TokenCounts`, `ModelPrice`, `ModelUsage` and the per-tool `StageUsage`; `UsageRecord` and `ExportRow` extend what exists. The Claude Code record shape (assistant records with a model and usage counts by kind, an ISO timestamp, a session id, a message id and a working folder) was checked on this machine by field names only: `message.usage` holds input, output, cache read, cache creation and cache creation by lifetime counts. Edit and write tool calls were not present in the sessions checked, so `FileWrite` for Claude Code stays an assumption (BR6.1).

```mermaid
erDiagram
  UsageSource ||--o{ UsageRecord : owns
  UsageSource ||--o{ FileWrite : owns
  UsageRecord ||--o| TokenCounts : has
  UsageRecord }o--|| StageUsage : "attributed to"
  ModelPrice ||--o{ ModelUsage : prices
  StageUsage ||--o{ ModelUsage : breaks_down
  StageUsage }o--|| IntentCost : sums_into
  StageUsage ||--|| ExportRow : exported_as
```
<!-- Text fallback: a usage source owns its usage records and file writes. A record may hold token counts and is attributed to a stage usage. A stage usage breaks down into model usages, which are priced by model prices, and sums into the intent cost. A stage usage is exported as one export row. -->
