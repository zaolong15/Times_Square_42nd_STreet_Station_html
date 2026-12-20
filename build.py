#!/usr/bin/env python3
"""Build the single-file deliverable (index.html) for LAST LOCAL.

Usage:
    python3 build.py [--out index.html]

Requires Node.js packages from package.json (three, esbuild):
    npm install
"""
import argparse
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")


def find_esbuild():
    candidates = []
    env = os.environ.get("ESBUILD_BIN")
    if env:
        candidates.append([env])
    for rel in ("vendor/esbuild", "vendor/esbuild.exe",
                "node_modules/.bin/esbuild", "node_modules/.bin/esbuild.cmd"):
        p = os.path.join(ROOT, rel)
        if os.path.isfile(p):
            candidates.append([p])
    for name in ("esbuild", "esbuild.cmd"):
        p = shutil.which(name)
        if p:
            candidates.append([p])
    for cmd in candidates:
        try:
            r = subprocess.run(cmd + ["--version"], capture_output=True, text=True)
            if r.returncode == 0:
                return cmd
        except OSError:
            pass
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if npx:
        return [npx, "--yes", "esbuild"]
    return None


def main():
    ap = argparse.ArgumentParser(description="Build index.html for LAST LOCAL")
    ap.add_argument("--out", default=os.path.join(ROOT, "index.html"),
                    help="output HTML path (default: ./index.html)")
    args = ap.parse_args()

    esbuild = find_esbuild()
    if not esbuild:
        sys.exit("esbuild not found. Run `npm install` first (or set ESBUILD_BIN).")
    if not os.path.isdir(os.path.join(ROOT, "node_modules", "three")):
        sys.exit("three is not installed. Run `npm install` first.")

    tpl = open(os.path.join(SRC, "template.html"), encoding="utf-8").read()
    parts = []
    for name in sorted(os.listdir(os.path.join(SRC, "js"))):
        if not name.endswith(".js"):
            continue
        path = os.path.join(SRC, "js", name)
        parts.append("// ===== " + name + " =====\n" + open(path, encoding="utf-8").read())
    js = "\n\n".join(parts)

    cmd = esbuild + [
        "--bundle", "--format=esm", "--minify", "--legal-comments=none",
        "--target=es2020", "--loader=js", "--sourcefile=src/bundle.js",
    ]
    res = subprocess.run(cmd, input=js, capture_output=True, text=True,
                         encoding="utf-8", cwd=ROOT)
    if res.returncode != 0:
        sys.stderr.write(res.stderr)
        sys.exit(res.returncode)
    minjs = res.stdout
    banner = ("/*! LAST LOCAL — Times Square–42nd Street. "
              "Bundles Three.js r170 (MIT License, (c) three.js authors). */\n")
    minjs = banner + minjs

    fonts_css = open(os.path.join(SRC, "fonts", "embedded.css"), encoding="utf-8").read()
    out = tpl.replace("/*__FONTS__*/", fonts_css).replace("/*__APP__*/", minjs)

    out_path = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)
    print("built %s (%d bytes; %d JS lines)" % (out_path, len(out.encode("utf-8")), len(js.splitlines())))


if __name__ == "__main__":
    main()
