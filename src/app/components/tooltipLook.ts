/**
 * The look every NervDAO tooltip shares: opaque on the cards' darkest gray, rounded, with a faint
 * border and shadow. react-tooltip 6 dropped data-tooltip-html, so each tooltip takes its content
 * as children of its own <Tooltip>.
 */
export const tooltipLook = {
  opacity: 1,
  border: "1px solid #FFFFFF33",
  style: {
    color: "#fff",
    backgroundColor: "#232323",
    borderRadius: "8px",
    boxShadow: "0px 4px 6px -2px #88888814,0px 10px 15px -3px #8888881F",
    // Above the card content it is rendered among: the Request info's tooltip lives in the form
    // card, whose positioned amount field otherwise painted over it.
    zIndex: 10,
  },
} as const;
