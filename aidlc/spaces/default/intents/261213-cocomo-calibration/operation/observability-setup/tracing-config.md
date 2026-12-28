# Tracing Configuration

No X-Ray and no distributed tracing. The tool is one local process with no requests between services.

The closest thing to a trace of a calibrated figure is the chain the tool already shows:
1. `calibrate` lists, per scope, the intents used and their lines, manual hours and uncalibrated COCOMO hours.
2. The report's "Settings in effect" names the factor per scope and the line setting.
3. Each per-intent row in the explanation shows the factor used and the lines per hour.

Together they let you follow any `cocomo h` figure back to its lines, its scope's factor, and the intents that set that factor.
