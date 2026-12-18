import React from "react";
import { Info } from "lucide-react";

/**
 * The icon a plain-text tooltip opens from. A button, so the keyboard reaches it and `label`
 * names it; react-tooltip opens a hover tooltip on a tap too.
 */
export function TooltipIcon({ id, label }: { id: string; label: string }) {
  return (
    <button type="button" aria-label={label} data-tooltip-id={id}>
      <Info aria-hidden size={16} className="text-gray-400" />
    </button>
  );
}
