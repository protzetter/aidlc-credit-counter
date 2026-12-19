# Requirements Analysis Questions

Your request: "i would like to have a much more attractive user experience based on react for example, i also want to see the internet, and the progress for each intent"

The tool today prints text and can write a static HTML page with SVG bar charts (`report --html`). It reads Kiro sessions and the `aidlc/` audit trail on your machine, and has no JSON output and no dependencies.

## Q1. [Product owner] What did you mean by "see the internet"?

Why it matters: this decides whether the UI is a local page or something published online.

A. I meant "see the intents": all intents of the project side by side in one view
B. A page in my web browser (opened locally on my machine) instead of the terminal
C. A page I can share online with others (a link or hosted page)
D. Show data from the internet (for example live figures from Kiro's own usage page)
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] What should "progress for each intent" show?

Why it matters: the tool has stage windows from the audit trail (which stage ran, when, and whether it is finished), but no list of how many stages a plan has in total.

A. A progress bar per intent: stages completed out of the stages planned for its plan (express, feature, and so on), plus the current stage
B. Option A, plus credits and hours per stage when you open an intent
C. A timeline of the stages of each intent (start and end), without a percentage
X. Other (please specify)

[Answer]: B

## Q3. [Developer] How should the React page get its data?

Why it matters: a browser page cannot read Kiro's session files or the `aidlc/` folder by itself.

A. A new command that starts a small local server and opens the React app, reading live data each time you reload
B. A new command that writes one self-contained HTML file with the React app and the data embedded (like `--html` today; works offline, data is a snapshot)
C. A new `--json` output only, and the React app is a separate project that reads that file
X. Other (please specify)

[Answer]: B

## Q4. [Developer] How should we treat the "no dependencies" rule for the command-line tool?

Why it matters: the tool has no dependencies today and installs by copying a folder. React needs a build step.

A. Keep the command-line tool dependency-free: the React app lives in its own folder, is built once, and the built files are committed so users need no `npm install`
B. Allow dependencies in the package: users run `npm install` and a build
X. Other (please specify)

[Answer]: A
