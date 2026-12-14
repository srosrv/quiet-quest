#!/usr/bin/env python3
"""One-time converter: turns three.js's GLTFLoader (and the two helpers it imports) into one
classic script, like tools/vendor-three.py does for three.js itself.

Our classic THREE is frozen, so the loaders go on their own global: THREE_ADDONS =
{ GLTFLoader, SkeletonUtils, BufferGeometryUtils }.

One patch: GLTFLoader normally reads textures with ImageBitmapLoader, which fetch()es the image's
blob: URL. index.html's security policy (connect-src 'none') blocks every fetch, so the loader is
made to use TextureLoader (an <img> element) instead. Nothing is ever loaded from the network:
the knight world passes GLB data that is already in memory.

Usage: python3 tools/vendor-three-addons.py <three/examples/jsm dir or a folder with the 3 files> vendor/three-addons.js
"""
import re
import sys
from pathlib import Path

FILES = [  # (file, module name) in dependency order
    ("BufferGeometryUtils.js", "BufferGeometryUtils"),
    ("SkeletonUtils.js", "SkeletonUtils"),
    ("GLTFLoader.js", "GLTFLoaderModule"),
]
IMPORT_THREE = re.compile(r"^import \{([^}]*)\} from 'three';\s*$", re.M)
IMPORT_LOCAL = re.compile(r"^import \{([^}]*)\} from '\.\./(?:utils|loaders)/(\w+)\.js';\s*$", re.M)
EXPORT = re.compile(r"^export \{([^}]*)\};\s*$", re.M)
LEFTOVER = re.compile(r"^\s*(import|export)\b", re.M)
BITMAP_CHOICE = "if ( typeof createImageBitmap === 'undefined' ||"


def find(root, name):
    for p in [root / name, root / "loaders" / name, root / "utils" / name]:
        if p.exists():
            return p.read_text()
    sys.exit("missing " + name)


def names(clause):
    return [n.strip() for n in clause.split(",") if n.strip()]


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    root, out = Path(sys.argv[1]), Path(sys.argv[2])
    parts = []
    for fname, mod in FILES:
        src = find(root, fname)
        m = IMPORT_THREE.search(src)
        if not m:
            sys.exit("no three import in " + fname)
        src = src[: m.start()] + "const { " + ", ".join(names(m.group(1))) + " } = THREE;\n" + src[m.end():]
        src = IMPORT_LOCAL.sub(lambda mm: "const { " + ", ".join(names(mm.group(1))) + " } = " + mm.group(2) + ";\n", src)
        exports = EXPORT.findall(src)
        if len(exports) != 1:
            sys.exit("expected one export list in " + fname)
        src = EXPORT.sub("", src)
        if fname == "GLTFLoader.js":
            if src.count(BITMAP_CHOICE) != 1:
                sys.exit("GLTFLoader texture-loader choice not found; check the patch")
            src = src.replace(BITMAP_CHOICE, "if ( true /* Quiet Quest: never fetch blob: URLs (CSP) */ ||")
        left = LEFTOVER.search(src)
        if left:
            sys.exit("module syntax left in " + fname + ": " + src[left.start(): left.start() + 80])
        parts.append("const " + mod + " = (function () {\n'use strict';\n" + src
                     + "\nreturn { " + ", ".join(names(exports[0])) + " };\n})();\n")
    header = ("/* three.js r187 addons (GLTFLoader, SkeletonUtils, BufferGeometryUtils) converted to a classic\n"
              " * script by tools/vendor-three-addons.py. Copyright 2010-2026 Three.js Authors, MIT License\n"
              " * (see three-LICENSE.txt). */\n")
    body = ("(function (global) {\n'use strict';\nconst THREE = global.THREE;\n" + "".join(parts)
            + "global.THREE_ADDONS = Object.freeze({ GLTFLoader: GLTFLoaderModule.GLTFLoader, "
              "SkeletonUtils: SkeletonUtils, BufferGeometryUtils: BufferGeometryUtils });\n"
            + "})(typeof window !== 'undefined' ? window : globalThis);\n")
    out.write_text(header + body)
    print("wrote", out, len(header + body), "bytes")


if __name__ == "__main__":
    main()
