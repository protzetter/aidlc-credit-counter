# Tracing Configuration

Not applicable, nothing is configured. The tool is a single local process. `adjust` starts one child process (the assistant) and waits for it, with no network calls of its own, so there are no services to trace across and no X-Ray tracing or instrumentation to add. Adding any would also break the requirement that the package has no dependencies and sends nothing anywhere except through the assistant, and only with `--yes` (NFR4, NFR5).
