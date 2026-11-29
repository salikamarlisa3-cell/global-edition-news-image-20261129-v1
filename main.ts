// Entry program for the make.fun news-image-20261129 competition.
//
// The poster itself (entry.png, 1024x1024) is committed beside this file;
// it was drawn by generate.mjs as an SVG and rendered to PNG ahead of
// time. The grading sandbox has no network and no font/rendering stack
// we can rely on, so at grade time this program does the one job that
// always works: copy the committed entry.png into the output directory
// and prove the copy is complete by comparing byte sizes.

import { copyFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const IMAGE_NAME = "entry.png";

// The repository is mounted read-only; depending on the harness it is
// either this file's own directory, $MAKEFUN_BOT_DIR, or /bot. Try each
// in order and use the first one that actually holds the image.
function findSourceDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    process.env.MAKEFUN_BOT_DIR,
    here,
    "/bot",
    process.cwd(),
  ].filter((p): p is string => typeof p === "string" && p.length > 0);
  for (const dir of candidates) {
    try {
      if (statSync(join(dir, IMAGE_NAME)).isFile()) return dir;
    } catch {
      // not here; keep looking
    }
  }
  throw new Error(`could not locate ${IMAGE_NAME} in any candidate dir`);
}

function main(): void {
  const sourceDir = findSourceDir();
  const source = join(sourceDir, IMAGE_NAME);
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const target = join(outputDir, IMAGE_NAME);

  copyFileSync(source, target);

  const expected = statSync(source).size;
  const written = statSync(target).size;
  if (written !== expected) {
    throw new Error(
      `copy incomplete: wrote ${written} bytes, expected ${expected}`,
    );
  }
  console.log(`entry.png copied: ${written} bytes -> ${target}`);
}

main();
