"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Dashboard } from "./Dashboard";
import Title from "./Ttitle";
import Deposit from "./Deposit";
import { icons, Info, Menu, Globe, Check } from "lucide-react";
import { useGetExplorerLink } from "@/hooks/Explorer";
import Ickb from "./Ickb";
import { Tooltip } from "react-tooltip";
import { tooltipLook } from "./tooltipLook";
import IckbInfo from "./IckbInfo";
import { IckbModal } from "./IckbModal";
import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES, SupportedLanguage } from "@/i18n/config";
import LanguageSwitcher from "./LanguageSwitcher";
import Transfer from "./Transfer";
import { ccc } from "@ckb-ccc/connector-react";
import { ickb } from "@ickb/sdk";
import { IckbTransactionProvider } from "@/context/IckbTransactionProvider";
import { ickbStateOptions, identityKey } from "@/cores/ickb";
import { formatBalance } from "@/utils/stringUtils";
import { useQuery } from "@tanstack/react-query";

/** The nav's mark that some iCKB is Collectable: NervDAO's accent cyan, the active nav item's
 *  border, ringed in the nav's background so it stands off the icon's top-right corner. */
function CollectableDot() {
  return (
    <span
      aria-hidden
      className="absolute top-0 right-0 w-2 h-2 rounded-full bg-cyan-500 ring-2 ring-gray-950"
    />
  );
}

function NavIcon({ icon, iconName, dot }: { icon: keyof typeof icons; iconName?: string; dot?: boolean }) {
  const Icon = icons[icon];
  return (
    // flex, so the inline image adds no line-box gap and the icon sits where it did.
    <span className="relative flex">
      {iconName ? <img src={"/svg/icon-" + iconName + ".svg"} alt={iconName} className={iconName === "ickb" ? "w-8 h-8" : "w-7 h-7"} /> : <Icon className="w-7 h-7" />}
      {dot && <CollectableDot />}
    </span>
  );
}

/**
 * The iCKB pool's figures beside the title: TVL, compact as a headline figure of 10^5 to 10^8
 * CKB reads best, with two decimals as the page's other figures (its tooltip gives the exact
 * amount and what it counts); and APY, a protocol rate like TVL. One label and value pattern
 * for both.
 */
function IckbStats({ state, lang, className }: { state: ickb.State; lang: SupportedLanguage; className: string }) {
  const { t } = useTranslation();
  const tvl = new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US", {
    notation: "compact",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(ccc.fixedPointToString(state.poolCkb)));
  const stat = (label: string, value: string, tooltip?: string) => (
    <span className="flex items-baseline gap-2 whitespace-nowrap cursor-default" data-tooltip-id={tooltip}>
      <span className="font-work-sans text-sm font-normal text-gray-400">{label}</span>
      <span className="font-play font-bold text-xl text-white tabular-nums">{value}</span>
    </span>
  );
  return (
    <span className={`items-baseline gap-x-4 gap-y-1 flex-wrap ${className}`}>
      {stat(t("ickbTvl.label"), `${tvl} CKB`, "tvl-tooltip")}
      {stat(t("dashboardProfile.apy"), `~${state.apyPercent.toFixed(2)}%`)}
    </span>
  );
}

function NavItem({
  icon,
  label,
  isActive,
  onClick,
  iconName,
  note
}: {
  icon: keyof typeof icons;
  iconName?: string;
  label: string;
  isActive?: boolean;
  onClick?: () => void;
  /** A status read with the label and marked by the dot. */
  note?: string;
}) {
  return (
    <li
      className={`flex flex-col cursor-pointer flex-grow min-w-14 py-2 items-center  justify-center hover:bg-gray-700 hover:border-b-2 lg:border-l-2 lg:hover:border-b-0 lg:hover:border-l-2 hover:border-cyan-500 ${isActive ? "bg-gray-700 border-b-2 lg:border-b-0 lg:border-l-2 border-cyan-500" : "border-gray-950"
        }`}
      onClick={onClick}
    >
      <NavIcon icon={icon} iconName={iconName} dot={!!note} />

      <p className="font-work-sans text-xs transform scale-75">{label}{note && <span className="sr-only"> {note}</span>}</p>
    </li>
  );
}

function NavItemMobile({
  iconName,
  icon,
  label,
  isActive,
  onClick,
  note,
}: {
  iconName?: string;
  icon: keyof typeof icons;
  label: string;
  isActive?: boolean;
  onClick?: () => void;
  note?: string;
}) {
  return (
    <li
      className={`flex flex-grow cursor-pointer min-w-14 pl-6 py-2 items-center border-cyan-500 ${isActive ? "bg-gray-700 border-b-2 lg:border-b-0 lg:border-l-2" : ""
        }`}
      onClick={onClick}
    >
      <NavIcon icon={icon} iconName={iconName} dot={!!note} />
      <p className="font-work-sans transform scale-75">{label}{note && <span className="sr-only"> {note}</span>}</p>
    </li>
  );
}

// The pages a URL hash opens, so a link such as ickb.org's to "/#ickb" lands on the iCKB tab; any
// other hash, or none, opens the Dashboard as before, and is left as it is.
const PAGES = ["dashboard", "deposit", "transfer", "ickb"];
const pageOfHash = () => {
  const page = location.hash.slice(1);
  return PAGES.includes(page) ? page : "dashboard";
};
const onHashChange = (change: () => void) => {
  addEventListener("hashchange", change);
  return () => removeEventListener("hashchange", change);
};

const AppLayout: React.FC = () => {
  // The page is the URL's hash, so the address is shareable and a pasted or edited hash switches
  // it. Read in the first client render: AppLayout shows only once a wallet is connected, client
  // state, so it is never server-rendered and no Dashboard shows first; the server snapshot only
  // keeps the old default should that change.
  const currentPage = useSyncExternalStore(onHashChange, pageOfHash, () => "dashboard");
  // Replaced, not pushed, so Back leaves the app rather than stepping through its tabs.
  // location.replace rather than history.replaceState: a fragment navigation fires hashchange,
  // which re-renders through the store above, so the URL stays the only state.
  const setCurrentPage = (page: string) => location.replace(`#${page}`);
  const [isOpen, setIsOpen] = useState(false);
  const { index } = useGetExplorerLink();
  const [infoOpen, setInfoOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const signer = ccc.useSigner();
  // Watches the iCKB state the Dashboard and iCKB page read (same key) without fetching it:
  // their own one-minute refetch keeps it fresh, and a second timer here would double the reads.
  // On other pages the mark shows the last read.
  const { data: ickbState } = useQuery({ ...ickbStateOptions(signer), enabled: false });
  const ickbNote = ickbState?.hasCollectable ? t("ickbOrderItem.all") : undefined;
  const currentLang = (Object.keys(SUPPORTED_LANGUAGES).includes(i18n.language) ? i18n.language : "en") as SupportedLanguage;

  const getTitle = () => {
    switch (currentPage) {
      case "dashboard":
        return t("common.dashboard");
      case "deposit":
        return t("common.deposit");
      case "transfer":
        return t("common.transfer");
      case "ickb":
        return <span className="flex items-center gap-x-4">
          <span className="flex items-center">
          iCKB
          <a
            data-tooltip-id="top-tooltip"
            className="hidden sm:flex"
          >
            <Info className="w-5 h-5 cursor-pointer ml-1 inline-block" />
          </a>
          <a
            className="flex sm:hidden"
            onClick={()=>{setInfoOpen(true)}}
          >
            <Info className="w-5 h-5 cursor-pointer ml-1 inline-block" />
          </a>
          </span>
          {ickbState && (
            <IckbStats state={ickbState} lang={currentLang} className="hidden lg:flex border-l border-white/20 pl-4" />
          )}
        </span>;
      default:
        return currentPage.charAt(0).toUpperCase() + currentPage.slice(1);
    }
  };

  const renderContent = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard setCurrentPage={setCurrentPage} />;
      case "deposit":
        return <Deposit />;
      case "transfer":
        return <Transfer />;
      case "ickb":
        return <Ickb />;
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:h-screen bg-gray-950 text-white">
      <aside className="bg-gray-950 px-0 pt-8 pb-4 border-r border-white-200 sm:flex flex-col items-stretch hidden">
        <div className="mb-6 flex justify-center items-center">
          <img src="./svg/plain-icon.svg" alt="logo" className="w-12 h-12" />
        </div>
        <nav className="flex items-stretch flex-grow w-16">
          <ul className="flex gap-2 flex-col items-stretch justify-between flex-grow">
            <div className="flex flex-col items-stretch gap-2">
              <NavItem
                icon="House"
                label={t("common.dashboard")}
                isActive={currentPage === "dashboard"}
                onClick={() => setCurrentPage("dashboard")}
              />
              <NavItem
                icon="Send"
                label={t("common.transfer")}
                isActive={currentPage === "transfer"}
                onClick={() => setCurrentPage("transfer")}
              />
              <NavItem
                icon="Download"
                label={t("common.deposit")}
                isActive={currentPage === "deposit"}
                onClick={() => setCurrentPage("deposit")}
              />
              <NavItem
                iconName="ickb"
                icon="ChartBarBig"
                label={t("common.ickb")}
                isActive={currentPage === "ickb"}
                onClick={() => setCurrentPage("ickb")}
                note={ickbNote}
              />
              <NavItem
                icon="ChartBarBig"
                label={t("common.explore")}
                onClick={() => window.open(`${index}/nervosdao`, "_blank")}
              />
              <NavItem
                iconName="omiga"
                icon="Store"
                label={t("common.omiga")}
                onClick={() => window.open("https://omiga.io", "_blank")}
              />
            </div>
            <div className="flex flex-col items-stretch gap-2">
              <NavItem
                icon="CodeXml"
                label={t("common.source")}
                onClick={() => window.open("https://github.com/ckb-devrel/nervdao", "_blank")}
              />
            </div>
          </ul>
        </nav>
      </aside>
      <aside className="bg-gray-950 border-b border-white-200 flex flex-col items-stretch sm:hidden">
        <div className="mx-4 py-2 flex justify-between items-center">
          <img src="./svg/plain-icon.svg" alt="logo" className="w-10 h-10" />
          <div className="flex items-center gap-2">
            {/* Phones hide the nav behind this button: it carries the dot while the menu is closed. */}
            <span className="relative flex">
              <Menu
                className="w-8 h-8 cursor-pointer"
                onClick={() => setIsOpen(!isOpen)}
              />
              {ickbNote && !isOpen && <CollectableDot />}
            </span>
          </div>
        </div>
        {isOpen ? (
          <nav className="flex flex-col items-stretch flex-grow py-2">
            <ul className="flex gap-2 flex-col items-stretch justify-between flex-grow">
              <NavItemMobile
                icon="House"
                label={t("common.dashboard")}
                isActive={currentPage === "dashboard"}
                onClick={() => setCurrentPage("dashboard")}
              />
              <NavItemMobile
                icon="Send"
                label={t("common.transfer")}
                isActive={currentPage === "transfer"}
                onClick={() => setCurrentPage("transfer")}
              />
              <NavItemMobile
                icon="Download"
                label={t("common.deposit")}
                isActive={currentPage === "deposit"}
                onClick={() => setCurrentPage("deposit")}
              />
               <NavItemMobile
                iconName="ickb"
                icon="ChartBarBig"
                label={t("common.ickb")}
                isActive={currentPage === "ickb"}
                onClick={() => setCurrentPage("ickb")}
                note={ickbNote}
              />
              <NavItemMobile
                icon="ChartBarBig"
                label={t("common.explore")}
                onClick={() => window.open(`${index}/nervosdao`, "_blank")}
              />
              <NavItemMobile
                iconName="omiga"
                icon="Store"
                label={t("common.omiga")}
                onClick={() => window.open("https://omiga.io", "_blank")}
              />
              <NavItemMobile
                icon="CodeXml"
                label={t("common.source")}
                onClick={() => window.open("https://github.com/ckb-devrel/nervdao", "_blank")}
              />
            </ul>
            <div className="border-t border-white/10 mt-2 pt-4 px-6 pb-4">
              <div className="flex items-center gap-1.5 text-white/50 text-sm mb-3 justify-center">
                <Globe className="w-4 h-4" />
                <span>{t("common.language")}</span>
              </div>
              <div className="flex gap-3">
                {(Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => i18n.changeLanguage(lang)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-sm transition-colors border ${
                      lang === currentLang
                        ? "border-cyan-400 text-white bg-[#00FAED1F]"
                        : "border-white/20 text-white/60 bg-white/5"
                    }`}
                  >
                    {lang === currentLang && <Check className="w-3.5 h-3.5" />}
                    {SUPPORTED_LANGUAGES[lang]}
                  </button>
                ))}
              </div>
            </div>
          </nav>
        ) : undefined}
      </aside>
      <main className="flex-1 flex flex-col py-8 px-4 lg:px-8 overflow-auto">
        <Title languageSwitcher={<LanguageSwitcher />}>{getTitle()}</Title>
        {/* Below lg the title row has no room for both figures beside the wallet and language
            buttons. */}
        {currentPage === "ickb" && ickbState && (
          <IckbStats state={ickbState} lang={currentLang} className="flex lg:hidden -mt-1 mb-4" />
        )}
        {/* Keyed by signer: a pending hash belongs to the wallet that sent it. */}
        <IckbTransactionProvider key={identityKey(signer)}>
          {renderContent()}
        </IckbTransactionProvider>
      </main>
      {/* clickable, so its Learn more link can be followed. */}
      <Tooltip id="top-tooltip" openOnClick clickable place="bottom-start" {...tooltipLook}>
        {IckbInfo({ whatIsIckb: t("ickbInfo.whatIsIckb"), desc: t("ickbInfo.desc"), fasterWithdrawals: t("ickbInfo.fasterWithdrawals"), fasterWithdrawalsDesc: t("ickbInfo.fasterWithdrawalsDesc"), greaterLiquidity: t("ickbInfo.greaterLiquidity"), greaterLiquidityDesc: t("ickbInfo.greaterLiquidityDesc"), learnMore: t("ickbInfo.learnMore") })}
      </Tooltip>
      {ickbState && (
        <Tooltip
          id="tvl-tooltip"
          place="bottom-start"
          {...tooltipLook}
          style={{ ...tooltipLook.style, maxWidth: "20rem" }}
        >
          {t("ickbTvl.tooltip", { amount: formatBalance(ccc.fixedPointToString(ickbState.poolCkb)) })}
        </Tooltip>
      )}
      {infoOpen&& <IckbModal isOpen={infoOpen} onClose={()=>setInfoOpen(false)} infos={IckbInfo({ whatIsIckb: t("ickbInfo.whatIsIckb"), desc: t("ickbInfo.desc"), fasterWithdrawals: t("ickbInfo.fasterWithdrawals"), fasterWithdrawalsDesc: t("ickbInfo.fasterWithdrawalsDesc"), greaterLiquidity: t("ickbInfo.greaterLiquidity"), greaterLiquidityDesc: t("ickbInfo.greaterLiquidityDesc"), learnMore: t("ickbInfo.learnMore") })} />
    }
    </div>
  );
};

export default AppLayout;
