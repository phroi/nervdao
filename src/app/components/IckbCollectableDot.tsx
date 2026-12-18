/** The mark that something is collectable, shared by the nav's iCKB item and the Collect step. */
export function CollectableDot({ className }: { className: string }) {
  return <span aria-hidden className={`absolute h-2 w-2 rounded-full bg-cyan-500 ring-2 ${className}`} />;
}
