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

  const iconBtn = "h-10 px-3 rounded-xl text-sm font-semibold text-ink-2 hover:text-ink-1 hover:bg-surface-1 transition-colors duration-150 cursor-pointer";

  return (
    <div className="sticky top-0 z-40 w-full border-b border-line bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:h-16 md:px-6">
      {showSettingsPage && (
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
        />
      )}
      <Wordmark className="mr-auto shrink-0 md:mr-8" />

      {/* desktop: tabs live in the header */}
      <SegmentedTabs
        size="lg"
        className="hidden w-[400px] md:flex"
        value={activeTab}
        onChange={setActiveTab}
        options={TABS}
      />

      <div className="flex items-center gap-0.5 md:ml-auto">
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

      {/* phone: tabs sit at the bottom, under the thumb. Portal: the blurred header would trap a fixed child */}
      {typeof document !== "undefined" && createPortal(<nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div role="tablist" className="mx-auto grid h-16 max-w-md grid-cols-4">
          {TABS.map((t) => {
            const on = t.value === activeTab;
            return (
              <button
                key={t.value}
                role="tab"
                aria-selected={on}
                onClick={() => setActiveTab(t.value)}
                className={`relative flex items-center justify-center text-[13px] font-semibold outline-none transition-colors focus-visible:text-ink-1 ${on ? "text-ink-1" : "text-ink-3"}`}
              >
                {on && <motion.span layoutId="bottom-tab" className="absolute top-0 h-0.5 w-8 rounded-full bg-blue-500" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>, document.body)}
    </div>
  );
}
