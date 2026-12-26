/**
 * HarnessList.tsx — what is on this machine, and whether the skills are wired.
 * このマシンにあるハーネスと、スキルの配線状態。
 *
 * Made by Nitin Sharma.
 */

import type { Harness } from "../types";

interface HarnessListProps {
  harnesses: Harness[];
}

export default function HarnessList({ harnesses }: HarnessListProps) {
  if (harnesses.length === 0) {
    return <p className="well__empty">Detecting harnesses…</p>;
  }

  return (
    <div className="harness-grid">
      {harnesses.map((harness) => (
        <div
          key={harness.id}
          className={`harness${harness.detected ? "" : " harness--off"}${
            harness.wired ? " harness--wired" : ""
          }`}
          title={harness.targets.join("\n") || harness.bin || harness.wiring}
        >
          <span className="harness__led" aria-hidden="true" />
          <span className="harness__text">
            <span className="harness__label">
              {harness.label}
              {harness.wired ? ` · ${harness.skills} skills` : ""}
            </span>
            <span className="harness__wiring">
              {!harness.detected
                ? "not found"
                : harness.wired
                  ? `installed — ${harness.wiring}`
                  : `not wired — ${harness.wiring}`}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
