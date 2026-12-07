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
export function InfoIcon({ info, place }: { info: React.JSX.Element; place: PlacesType }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <a className="hidden sm:flex" data-tooltip-id={id}>
        <Info className="w-5 h-5 cursor-pointer" />
      </a>
      <a className="flex sm:hidden" onClick={() => setOpen(true)}>
        <Info className="w-5 h-5 cursor-pointer" />
      </a>
      {createPortal(
        <>
          <Tooltip id={id} openOnClick clickable place={place} {...tooltipLook}>
            {info}
          </Tooltip>
          {open && <IckbModal isOpen onClose={() => setOpen(false)} infos={info} />}
        </>,
        document.body,
      )}
    </>
  );
}
