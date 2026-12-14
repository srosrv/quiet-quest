#!/usr/bin/env python3
"""One-time converter: turns three.js's ES-module build into one classic script.

Browsers refuse to load ES modules from a double-clicked (file://) page, so
Quiet Quest loads three.js as a plain <script> that defines window.THREE.

Usage: python3 tools/vendor-three.py <three/build dir> vendor/three.js
"""
import re
import sys
from pathlib import Path

EXPORT_RE = re.compile(r"^export \{([^}]*)\};\s*$", re.M)
EXPORT_FROM_RE = re.compile(r"^export \{[^}]*\} from '\./three\.core\.js';\s*$", re.M)
IMPORT_RE = re.compile(r"^import \{([^}]*)\} from '\./three\.core\.js';\s*$", re.M)
LEFTOVER_RE = re.compile(r"^\s*(import|export)\b", re.M)


def names(clause):
    out = []
    for part in clause.split(","):
        part = part.strip()
        if not part:
            continue
        if " as " in part:
            local, exported = [p.strip() for p in part.split(" as ")]
            out.append(f"{exported}: {local}")
        else:
            out.append(part)
    return out


def take_single(regex, text, what):
    matches = list(regex.finditer(text))
    if len(matches) != 1:
        sys.exit(f"expected exactly one {what}, found {len(matches)}")
    m = matches[0]
    return m, text[: m.start()] + text[m.end():]


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    build = Path(sys.argv[1])
    out = Path(sys.argv[2])
    core = (build / "three.core.js").read_text()
    mod = (build / "three.module.js").read_text()

    core_export, core_body = take_single(EXPORT_RE, core, "export list in three.core.js")
    mod_import, mod_body = take_single(IMPORT_RE, mod, "import in three.module.js")
    _, mod_body = take_single(EXPORT_FROM_RE, mod_body, "re-export in three.module.js")
    mod_export, mod_body = take_single(EXPORT_RE, mod_body, "export list in three.module.js")

    for label, body in (("three.core.js", core_body), ("three.module.js", mod_body)):
        left = LEFTOVER_RE.search(body)
        if left:
            line = body[left.start(): body.find("\n", left.start())]
            sys.exit(f"unexpected module syntax left in {label}: {line[:80]}")

    imported = ", ".join(n.strip() for n in mod_import.group(1).split(",") if n.strip())
    header = (
        "/* three.js r" + re.search(r"const REVISION = '(\d+)'", core).group(1)
        + " converted to a classic script by tools/vendor-three.py.\n"
        " * Original: Copyright 2010-2026 Three.js Authors, MIT License (see three-LICENSE.txt). */\n"
    )
    result = (
        header
        + "(function (global) {\n'use strict';\n"
        + "const __core = (function () {\n'use strict';\n"
        + core_body
        + "\nreturn { " + ", ".join(names(core_export.group(1))) + " };\n})();\n"
        + "const __mod = (function () {\n'use strict';\n"
        + "const { " + imported + " } = __core;\n"
        + mod_body
        + "\nreturn { " + ", ".join(names(mod_export.group(1))) + " };\n})();\n"
        + "global.THREE = Object.freeze(Object.assign({}, __core, __mod));\n"
        + "})(typeof window !== 'undefined' ? window : globalThis);\n"
    )
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(result)
    print(f"wrote {out} ({len(result) // 1024} KB)")


if __name__ == "__main__":
    main()
