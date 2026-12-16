#!/bin/bash
# Runs the logic tests with macOS's built-in JavaScriptCore engine.
cd "$(dirname "$0")/.." || exit 1
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
SRC=(js/core/ns.js $(ls js/core/*.js | grep -v '/ns.js$') js/scenarios/space/planets.js js/scenarios/space/creatures.js js/scenarios/space/journey.js js/scenarios/space/behaviors.js js/scenarios/space/world.js js/scenarios/knight/castles.js js/scenarios/knight/road.js js/scenarios/knight/sculpt.js js/scenarios/knight/world.js)
FILES=()
for f in "${SRC[@]}"; do [ -f "$f" ] && FILES+=("$f"); done
out=$("$JSC" tests/harness.js "${FILES[@]}" tests/*.test.js tests/report.js 2>&1)
status=$?
echo "$out"
if [ $status -ne 0 ] || echo "$out" | grep -q '^FAIL\|Exception\|Error:'; then exit 1; fi
echo "$out" | tail -1 | grep -q ', 0 failed$' || exit 1

# Setup screens, on a fake page.
ui=$("$JSC" tests/ui/fakedom.js tests/harness.js "${FILES[@]}" js/ui/dom.js js/ui/hud.js js/ui/setup.js tests/ui/*.uitest.js tests/ui/report.js 2>&1)
status=$?
echo "$ui"
if [ $status -ne 0 ] || echo "$ui" | grep -q '^FAIL\|Exception\|Error:'; then exit 1; fi
echo "$ui" | tail -1 | grep -q ', 0 failed$' || exit 1
