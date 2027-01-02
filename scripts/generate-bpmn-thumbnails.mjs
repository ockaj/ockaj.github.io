import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { chromium } from "@playwright/test";

const ROOT = process.cwd();
const MODELS_DIR = path.join(ROOT, "public", "BPMN_models");
const WIDTHS = [512, 768, 1024];

function walkSvgs(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSvgs(full));
    } else if (entry.name.endsWith(".svg")) {
      results.push(full);
    }
  }
  return results.sort();
}

function detectPythonPillow() {
  for (const bin of ["python3", "python"]) {
    try {
      const ok = execFileSync(
        bin,
        ["-c", "from PIL import features; print(features.check('webp'))"],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
      ).trim();
      if (ok === "True") {
        return bin;
      }
    } catch {
      // Try next Python executable
    }
  }

  throw new Error(
    "Python Pillow with WebP support is required. Install it via `pip install pillow`.",
  );
}

function encodeLosslessWebp(pythonBin, pngPath, webpPath) {
  const pyCode = [
    "import sys",
    "from PIL import Image",
    "im = Image.open(sys.argv[1]).convert('RGB')",
    "im.save(sys.argv[2], 'WEBP', lossless=True, quality=100, method=6)",
  ].join("; ");

  execFileSync(pythonBin, ["-c", pyCode, pngPath, webpPath], {
    stdio: "pipe",
  });
}

function parseViewBox(svgText, filePath) {
  const match = /viewBox="([^"]+)"/i.exec(svgText);
  if (!match) {
    throw new Error(`Missing viewBox in ${filePath}`);
  }
  const parts = match[1]
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`Invalid viewBox "${match[1]}" in ${filePath}`);
  }
  return { width: parts[2], height: parts[3] };
}

async function main() {
  const pythonBin = detectPythonPillow();
  const svgs = walkSvgs(MODELS_DIR);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bpmn-thumbs-"));
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    let totalBytes = 0;

    for (const svgPath of svgs) {
      const svgText = fs.readFileSync(svgPath, "utf8");
      const { width: vw, height: vh } = parseViewBox(svgText, svgPath);
      const dataUri = `data:image/svg+xml;base64,${Buffer.from(svgText, "utf8").toString("base64")}`;
      const stem = svgPath.slice(0, -4);
      const relStem = path.relative(ROOT, stem).replace(/\\/g, "/");

      for (const targetWidth of WIDTHS) {
        const targetHeight = Math.round((targetWidth * vh) / vw);
        await page.setViewportSize({
          width: targetWidth,
          height: targetHeight,
        });
        await page.setContent(
          `<!doctype html><html><body style="margin:0;background:#fff;overflow:hidden;"><img src="${dataUri}" style="display:block;width:${targetWidth}px;height:${targetHeight}px;" /></body></html>`,
          { waitUntil: "load" },
        );
        await page.locator("img").evaluate(async (img) => {
          if (typeof img.decode === "function") {
            await img.decode();
          }
        });

        const pngPath = path.join(
          tmpDir,
          `${path.basename(stem)}_${targetWidth}w.png`,
        );
        const webpPath = `${stem}_${targetWidth}w.webp`;
        await page.screenshot({ path: pngPath, type: "png" });
        encodeLosslessWebp(pythonBin, pngPath, webpPath);

        const size = fs.statSync(webpPath).size;
        totalBytes += size;
        console.log(
          `  ${relStem}_${targetWidth}w.webp (${targetWidth}x${targetHeight}) -> ${(size / 1024).toFixed(1)} KB`,
        );
      }
    }

    console.log(
      `\nGenerated ${svgs.length * WIDTHS.length} Lossless WebP thumbnails (${(totalBytes / 1024).toFixed(1)} KB total) via ${pythonBin}.`,
    );
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

await main();
