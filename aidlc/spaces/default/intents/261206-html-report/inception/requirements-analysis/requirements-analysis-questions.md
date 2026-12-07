# Requirements Analysis Questions

Intent: "can you publish an html report as well" (the report is the table `aidlc-stage-credits report` prints).

Context from the code: `report` builds its text in `runReport` and `formatIntentsReport` (`actions.mjs`, `intents.mjs`): a headline, a line with the number of intents, sessions and credit records, then the table (credits, `manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h`, `adj saved h`, a subtotal per intent, the "outside any stage" line and the TOTAL). `export` writes a JSON or CSV file the person names and refuses to replace an existing file without `--force`. `combine` prints a team report from several export files. The package has no dependencies and nothing leaves the machine except through `adjust`.

## Q1. What does "publish" mean here?

A. Write a self-contained HTML file on disk (`report --html <file>`); you open or share it yourself
B. Write the file, and also publish it: a GitHub Pages site or an HTML asset on each GitHub release, built by the release workflow
C. Other (please specify)

[Answer]: A

## Q2. Which output gets an HTML form?

A. `report` only
B. `report` and `combine` (the team report from export files)
C. `report`, `export` and `combine`
X. Other (please specify)

[Answer]: B

## Q3. What does the HTML page look like?

A. The same content as the text report: the headline, the table with every column, the subtotals, the "outside any stage" line and the TOTAL, as one static page with its own CSS, no JavaScript and no outside resources (it works offline and opens anywhere)
B. The same content with a little script: sortable columns and collapsible intents; still one file and no outside resources
C. A dashboard: the table plus charts (credits and hours per stage or per intent), drawn without any library
X. Other (please specify)

[Answer]: A

## Q4. How is it written?

A. `--html <file>` on the command, in addition to the text output on screen; an existing file is not replaced unless `--force` is given (as for `export`)
B. `--html <file>` in addition to the text output; an existing file is replaced without asking
C. A separate command, `aidlc-stage-credits html <file>`, that writes only the file
X. Other (please specify)

[Answer]: A
