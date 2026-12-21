"use client";
import { useState } from "react";
import Wordmark from "@/components/brand/Wordmark";
import { motion } from "framer-motion";
import SegmentedTabs from "../../motion/SegmentedTabs";
import SettingsPage from "./SettingsPage";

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
      <Wordmark className="shrink-0 mr-auto md:mr-6" />

      <SegmentedTabs
        size="lg"
        className="order-last w-full md:order-none md:w-[380px]"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "home", label: "Today" },
          { value: "attendance", label: "Attendance" },
          { value: "exams", label: "Exams" },
          { value: "hostel", label: "Hostel" },
        ]}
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
    </div>
  );
}
