import React, { useId, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { Tooltip, type PlacesType } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import { IckbModal } from "./IckbModal";

/**
 * An info icon opening `info`: a tooltip from sm, clickable so a link in it can be followed, and
 * a modal on a phone. Both render in the body, so a heading the icon sits in neither styles
 * their text nor holds their blocks.
 */
export function InfoIcon({
  info,
  label,
  place,
}: {
  info: React.JSX.Element;
  /** The button's name, for the keyboard and screen readers. */
  label: string;
  place: PlacesType;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={label} className="hidden sm:flex" data-tooltip-id={id}>
        <Info aria-hidden className="w-5 h-5 cursor-pointer" />
      </button>
      <button type="button" aria-label={label} className="flex sm:hidden" onClick={() => setOpen(true)}>
        <Info aria-hidden className="w-5 h-5 cursor-pointer" />
      </button>
      {createPortal(
        <>
          <Tooltip id={id} clickable place={place} {...tooltipLook}>
            {info}
          </Tooltip>
          {open && <IckbModal isOpen onClose={() => setOpen(false)} infos={info} />}
        </>,
        document.body,
      )}
    </>
  );
}
