# Tracing Configuration

No X-Ray and no distributed tracing. The tool is one local process with no requests between services, and the page's one script makes no network call.

The closest thing to a trace is the timeline chart on the `report` page. It places each stage's windows from the AI-DLC audit log on a UTC time axis, so you can see where the time of an intent went. It shows only what the audit log records, and it adds no tracing of its own.
