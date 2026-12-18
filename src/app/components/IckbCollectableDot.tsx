/**
 * The mark that something is collectable: NervDAO's accent cyan, the active nav item's border.
 * One dot for every place that shows it, the nav's iCKB item and the Collect step, so a
 * user meets it on the step named Collect and reads it the same on the nav. Each host shows it
 * from the one iCKB state read, so they all show and go in the same render. `className` places
 * it on its host's corner and rings it in the surface behind, so it stands off the icon;
 * absolute, so it moves nothing.
 */
export function CollectableDot({ className }: { className: string }) {
  return <span aria-hidden className={`absolute h-2 w-2 rounded-full bg-cyan-500 ring-2 ${className}`} />;
}
