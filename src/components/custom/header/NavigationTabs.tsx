"use client";
import { useState } from "react";
import Wordmark from "@/components/brand/Wordmark";
import { motion } from "framer-motion";
import { createPortal } from "react-dom";
import SegmentedTabs from "../../motion/SegmentedTabs";
import SettingsPage from "./SettingsPage";

const TABS = [
  { value: "home", label: "Today" },
  { value: "attendance", label: "Attendance" },
  { value: "exams", label: "Exams" },
  { value: "hostel", label: "Hostel" },
];

export default function NavigationTabs({
  activeTab,
  setActiveTab,
  handleLogOutRequest,
  handleReloadRequest,
  currSemesterID,
  setCurrSemesterID,
  handleLogin,
  setIsReloading,
  username,
  password,
  setPassword,
  settings,
  setSettings
}) {
  const [isSpinning, setIsSpinning] = useState(false);
  const [showSettingsPage, setShowSettingsPage] = useState<boolean>(false);

  const handleReloadClick = async () => {
    setIsSpinning(true);
    await handleReloadRequest();
    setTimeout(() => setIsSpinning(false), 600);
  };

  const iconBtn = "h-10 px-3.5 rounded-xl text-sm font-semibold text-ink-2 hover:text-ink-1 hover:bg-surface-1/80 transition-colors duration-150 cursor-pointer";

  return (
    <div className="sticky top-0 z-40 w-full bg-background">
      <div className="mx-auto flex flex-wrap md:flex-nowrap md:h-16 max-w-6xl items-center gap-x-2 gap-y-2 px-3 py-2 md:py-0 md:px-6">
      {/* portal: inside the sticky header it can't sit above the phone tab bar */}
      {showSettingsPage && createPortal(
        <SettingsPage
          handleClose={() => setShowSettingsPage(false)}
          currSemesterID={currSemesterID}
          setCurrSemesterID={setCurrSemesterID}
          handleLogin={handleLogin}
          setIsReloading={setIsReloading}
          handleLogOutRequest={handleLogOutRequest}
          password={password}
          username={username}
          setPassword={setPassword}
          settings={settings}
          decimalValues={settings.decimalValues}
          setDecimalValues={(val: boolean) => {
              setSettings(prev => ({ ...prev, decimalValues: val }))
              localStorage.setItem("settings", JSON.stringify({ ...settings, decimalValues: val }))
            }
          }
          loadingScreen={settings.loadingScreen}
          setLoadingScreen={(val: boolean) => {
              setSettings(prev => ({ ...prev, loadingScreen: val }))
              localStorage.setItem("settings", JSON.stringify({ ...settings, loadingScreen: val }))
            }
          }
        />,
        document.body
      )}
      <button
        onClick={() => { setActiveTab("home"); window.scrollTo({ top: 0 }); }}
        aria-label="Go to Today"
        className="shrink-0 mr-auto md:mr-6 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--marker)]"
      >
        <Wordmark />
      </button>

      {/* desktop: tabs in the header */}
      <SegmentedTabs
        size="lg"
        className="hidden md:flex md:w-[380px]"
        value={activeTab}
        onChange={setActiveTab}
        options={TABS}
      />

      <div className="flex items-center gap-1 md:ml-auto">
        <motion.button
          onClick={handleReloadClick}
          whileTap={{ scale: 0.97 }}
          aria-label="Refresh from VTOP"
          title="Refresh from VTOP"
          className={iconBtn}
        >
          <span className={isSpinning ? "opacity-50" : ""}>{isSpinning ? "Refreshing" : "Refresh"}</span>
        </motion.button>
        <button onClick={() => setShowSettingsPage(true)} aria-label="Settings" title="Settings" className={iconBtn}>
          Settings
        </button>
      </div>
      </div>

      {/* phone: tabs at the bottom, under the thumb. Portal to body so nothing above can trap the fixed bar */}
      {typeof document !== "undefined" && createPortal(
        <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/95 pb-[env(safe-area-inset-bottom)] md:hidden">
          <div role="tablist" className="mx-auto grid h-14 max-w-md grid-cols-4">
            {TABS.map((t) => {
              const on = t.value === activeTab;
              return (
                <button
                  key={t.value}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActiveTab(t.value)}
                  className={`relative flex items-center justify-center text-[13px] font-semibold outline-none transition-colors focus-visible:text-ink-1 ${on ? "font-display text-[15px] text-ink-1" : "text-ink-2"}`}
                >
                  {on && <motion.span layoutId="bottom-tab" className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--marker)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>,
        document.body
      )}
    </div>
  );
}
