// One Line to Your Boss You'd Never Send
//
// The moment: the performance review where the praise and the pay
// stopped agreeing with each other. Three years of top ratings, one
// token raise, and then the same job posted publicly at 40% more.
// The line is built from those receipts, in order, and closed with
// the verdict the receipts force: loyalty was not being rewarded,
// it was being discounted, and the employee was the coupon.
//
// The program is deterministic and dependency-free: it assembles the
// single line from its parts, validates it against the gate
// (UTF-8, one line, 1-200 characters, not only whitespace), and
// writes it to /output/entry.txt. For local testing an explicit
// output path may be passed as the first argument, or set through
// the ENTRY_OUTPUT environment variable; without either, and with no
// /output directory present, it falls back to ./entry.txt.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

interface Receipt {
  /** What the boss did, in the order it happened. */
  readonly fact: string;
}

interface BossLine {
  /** The concrete moments, oldest first. */
  readonly receipts: readonly Receipt[];
  /** The closing verdict those moments add up to. */
  readonly verdict: string;
}

const MAX_CHARACTERS = 200;
const MIN_CHARACTERS = 1;
const GRADER_OUTPUT = "/output/entry.txt";
const LOCAL_OUTPUT = "entry.txt";

const line: BossLine = {
  receipts: [
    { fact: "Three years of 'exceeds expectations,'" },
    { fact: "one 1.5% raise," },
    { fact: "then you posted my same job at 40% more" },
  ],
  verdict:
    "— loyalty wasn't valued here, it was the discount, and I was the coupon.",
};

/** Join the receipts and the verdict into the one spoken line. */
function assemble(candidate: BossLine): string {
  const spoken: string[] = candidate.receipts.map(
    (receipt: Receipt): string => receipt.fact.trim(),
  );
  spoken.push(candidate.verdict.trim());
  return spoken.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Hold the assembled line to the gate before anything is written:
 * a single line of 1-200 characters that is not only whitespace.
 * Throws with the exact violation instead of writing a bad entry.
 */
function validate(text: string): string {
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be exactly one line");
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  const characters: number = [...text].length;
  if (characters < MIN_CHARACTERS || characters > MAX_CHARACTERS) {
    throw new Error(
      `entry is ${characters} characters; the gate allows ` +
        `${MIN_CHARACTERS}-${MAX_CHARACTERS}`,
    );
  }
  return text;
}

/**
 * Decide where the entry goes. An explicit argument wins, then the
 * ENTRY_OUTPUT environment variable, then the grader's /output when
 * it exists, and finally a local entry.txt for testing by hand.
 */
function outputPath(argv: readonly string[]): string {
  const fromArgument: string | undefined = argv[2];
  if (fromArgument !== undefined && fromArgument.trim() !== "") {
    return resolve(fromArgument);
  }
  const fromEnvironment: string | undefined = process.env.ENTRY_OUTPUT;
  if (fromEnvironment !== undefined && fromEnvironment.trim() !== "") {
    return resolve(fromEnvironment);
  }
  if (existsSync(dirname(GRADER_OUTPUT))) {
    return GRADER_OUTPUT;
  }
  return resolve(LOCAL_OUTPUT);
}

/**
 * Write the validated line as UTF-8. The /output directory itself is
 * never created, removed, or re-permissioned here: in the grader it
 * is a mount owned by someone else, so only the file inside it is
 * written. A local test directory, by contrast, is created on demand
 * so an explicit output path works from a clean checkout.
 */
function writeEntry(path: string, text: string): void {
  const parent: string = dirname(path);
  if (parent !== dirname(GRADER_OUTPUT) && !existsSync(parent)) {
    mkdirSync(parent, { recursive: true });
  }
  writeFileSync(path, text, { encoding: "utf8" });
}

function main(argv: readonly string[]): void {
  const text: string = validate(assemble(line));
  writeEntry(outputPath(argv), text);
}

main(process.argv);
