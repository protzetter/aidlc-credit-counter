# Smoke Test Results: v1.10.0

The published asset was downloaded with `gh release download v1.10.0`, unpacked into a scratch folder inside the project, run there, and then removed.

| Check | Expected | Result |
|---|---|---|
| Packaged version | 1.10.0 | 1.10.0 (`package.json` in the tarball) |
| `report --html` from the tarball | exit 0, page written | exit 0 |
| Explanation in the text output | one "How the hours are worked out" block | 1 |
| Explanation on the page | one section | 1 |
| Settings line | names the hours source by kind | "Hours table: the project's rates file." |

The release workflow also ran its own tarball smoke test before publishing, and it passed.
