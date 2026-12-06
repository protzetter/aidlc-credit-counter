# Tracing Configuration

Not applicable, nothing is configured. The tool is a single local process with no network calls and no services to trace across (`cocomo h` is plain arithmetic on files it already reads), so there is no X-Ray tracing and no instrumentation to add. Adding any would also break the requirement that the package has no dependencies and sends nothing anywhere (NFR4, NFR5).
