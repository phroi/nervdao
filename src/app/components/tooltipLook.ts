/**
 * The look and trigger every iCKB tooltip shares: it opens on click or tap, as NervDAO's own
 * tooltip in AppLayout does. react-tooltip 6 dropped data-tooltip-html, so each tooltip takes its
 * content as children of its own <Tooltip>.
 */
export const tooltipLook = {
  openOnClick: true,
  opacity: 1,
  border: "1px solid #FFFFFF33",
  style: {
    color: "#fff",
    backgroundColor: "#232323",
    borderRadius: "8px",
    boxShadow: "0px 4px 6px -2px #88888814,0px 10px 15px -3px #8888881F",
    // Above positioned content later in its card, which would otherwise paint over it.
    zIndex: 10,
  },
} as const;

/** The look of a tooltip of amounts, which a phone must fit whole. */
export const amountsTooltipLook = {
  ...tooltipLook,
  // react-tooltip 6 pads its content wrapper, not the tooltip, and its CSS is unlayered, so the
  // phone padding targets the wrapper and needs the important mark.
  className: "max-sm:[&>.react-tooltip-content-wrapper]:px-3!",
  // Capped at the screen, for long amounts on a phone.
  style: { ...tooltipLook.style, maxWidth: "calc(100vw - 16px)" },
} as const;
