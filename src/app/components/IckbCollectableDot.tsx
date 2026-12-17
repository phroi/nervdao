import { ccc } from "@ckb-ccc/connector-react";
import { useQuery } from "@tanstack/react-query";
import { ickbStateOptions } from "@/cores/ickb";

/**
 * The mark that something is collectable: NervDAO's accent cyan, the active nav item's border.
 * One dot for every place that shows it, the nav's iCKB item, the Collect step and the
 * convertible figure's wallet icon, so a user meets it on the step named Collect and reads it
 * the same elsewhere. Each dot watches the one state read the page polls, without fetching, so
 * they all show and go in the same render. `className` places it on its host's corner and rings
 * it in the surface behind, so it stands off the icon; absolute, so it moves nothing.
 */
export function CollectableDot({ className }: { className: string }) {
  const { data } = useQuery({ ...ickbStateOptions(ccc.useSigner()), enabled: false });
  return data?.hasCollectable ? (
    <span aria-hidden className={`absolute h-2 w-2 rounded-full bg-cyan-500 ring-2 ${className}`} />
  ) : null;
}
