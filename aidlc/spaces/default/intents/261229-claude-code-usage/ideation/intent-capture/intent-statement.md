# Intent Statement

## Problem Statement

The requester wants "the same" for Claude Code as the tool already does for its current usage source. [desc] Confirmed meaning: report Claude Code usage per AI-DLC stage and intent, the way Kiro credits are reported today. [Q1]

## Target Customer

- The requester, who reads the command-line report. [Q6]
- Teammates, who receive the `export` and `combine` files. [Q6]
- Stakeholders, who read the dashboard page. [Q6]

## Success Metrics

- Running the report in this project shows Claude Code usage for stages that were run with Claude Code. [Q8]
- The reported figures match what Claude Code itself reports for the same sessions, within a stated margin. [Q8]

## Initiative Trigger

The requester asked for the same capability for Claude Code. [desc]

## Initial Scope Signal

- Workflow-selected scope: `refactor`. [scope] (workflow-selected)
- Confirmed requirement: each Claude Code figure is shown as token counts plus an estimated dollar cost. [Q2]
- Confirmed requirement: one combined report shows Kiro and Claude Code figures, each stage showing which tool it came from. [Q3]
- Confirmed requirement: the data is read offline from Claude Code's session files on this machine, like the existing Kiro session files. [Q4]
- Confirmed requirement: the hours-saved estimate reuses the same hours table and calculation unchanged. [Q5]
- Confirmed requirement: the exports, the team view and the dashboard page are included. [Q6]
- Confirmed product boundary: the first version does not support any tool beyond Kiro and Claude Code. [Q7]

## Assumptions & Open Questions

- Claude Code's session files on this machine contain enough information (token counts, timestamps) to attribute usage to AI-DLC stages by time. [assumption]
- The dollar cost is estimated from a price table that the person maintains, because automatic price lookup was not requested. [assumption]
- The existing export file format can carry the new figures, or is extended in a way older exports remain readable. [assumption]
