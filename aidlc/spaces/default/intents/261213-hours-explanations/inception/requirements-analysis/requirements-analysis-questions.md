# Requirements Analysis Questions

Intent: "I want to prpvide explanation on the manual hours and cocomo hours in the report"

Context from the code scan (`inception/reverse-engineering/developer-scan.md`):

- **Today the report explains almost nothing about the hours.** It shows the headline, the column heads (`manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h`, `adj saved h`), the clamp footnote, and on the page "No bar means no figure."
- **Nothing in the report says:**
  - what `manual h` is (the hours a stage would take by hand, looked up per scope and complexity level from the built-in table or a rates file);
  - what `cocomo h` is (COCOMO II effort from the lines written during the intent, worked out once per intent and shared out over its stages by lines);
  - that `cocomo h` is not in the hours-saved figures;
  - what `n/a`, `no rate` and `no complexity` mean.
- **The full explanation lives only in the docs**, in `README.md` and `SKILL.md`.
- **Five printers build the output:** the text report, the `export` summary, the `combine` text, and the two HTML pages. Tests pin the current lines exactly, so an explanation would be new lines or a new section rather than changes to the existing ones.

## Q1. Where should the explanation appear?

A. The text report only (`aidlc-stage-credits [report]`)
B. The HTML pages only (`report --html` and `combine --html`)
C. The text report and the `report --html` page
D. Everywhere the hours are shown: the text report, `combine` (text and page) and the `report --html` page; `export` keeps its one-line summary
X. Other (please specify)

[Answer]: D

## Q2. When is it shown?

A. Always: the explanation is added at the end of the output (the text output changes for everyone)
B. Only with a new option, `--explain`; without it the output stays exactly as today
C. Always on the HTML page, and in the text output only with `--explain`
X. Other (please specify)

[Answer]: A

## Q3. What does it say?

A. Fixed definitions only:
   - what each hours column means;
   - that `cocomo h` is not in the saved figures, and is a share of one figure per intent;
   - what `n/a`, `no rate` and `no complexity` mean.
B. A, plus the settings in effect for this run:
   - where the manual hours came from (built-in table, the project's rates file, or `--rates-file`);
   - the complexity limits;
   - the COCOMO settings (A, the exponent B, hours per person-month, any rating that is not nominal).
C. B, plus the inputs per intent:
   - its complexity points and level;
   - the lines counted for COCOMO;
   - the intent's COCOMO figure before it is shared over the stages.
X. Other (please specify)

[Answer]: C

## Q4. On the HTML page, how is it laid out?

(Skip if Q1 leaves out the HTML page.)

A. One section at the end, "How the hours are worked out"
B. A short note under each hours chart, plus that section at the end
C. That section folded in a `details` element (closed), so the page stays short until opened
X. Other (please specify)

[Answer]: A
