"use client";
import { useState } from "react";
import { RefreshCcw, Settings, CalendarCheck2, GraduationCap, Home } from "lucide-react";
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

  return (
    <div className="sticky top-0 z-40 flex items-center gap-2 w-full px-3 py-2.5 border-b border-gray-200/70 dark:border-slate-800 midnight:border-gray-900 bg-white/75 dark:bg-slate-900/75 midnight:bg-black/75 backdrop-blur-xl">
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
      <button
        onClick={() => setShowSettingsPage(true)}
        aria-label="Settings"
        className="group shrink-0 h-10 w-10 flex items-center justify-center rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-200/70 dark:text-gray-300 dark:hover:text-white dark:hover:bg-slate-800 midnight:text-gray-300 midnight:hover:bg-gray-900 transition-colors cursor-pointer"
      >
        <Settings className="w-5 h-5 transition-transform duration-500 group-hover:rotate-90" />
      </button>

      <SegmentedTabs
        size="lg"
        className="flex-1 min-w-0"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "attendance", label: <span className="inline-flex items-center gap-1.5"><CalendarCheck2 className="w-4 h-4 hidden sm:block" />Attendance</span> },
          { value: "exams", label: <span className="inline-flex items-center gap-1.5"><GraduationCap className="w-4 h-4 hidden sm:block" />Exams</span> },
          { value: "hostel", label: <span className="inline-flex items-center gap-1.5"><Home className="w-4 h-4 hidden sm:block" />Hostel</span> },
        ]}
      />

      <motion.button
        onClick={handleReloadClick}
        whileTap={{ scale: 0.88 }}
        aria-label="Refresh data"
        className="shrink-0 h-10 w-10 flex items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 transition-colors cursor-pointer"
      >
        <motion.span
          animate={isSpinning ? { rotate: 360 } : { rotate: 0 }}
          transition={isSpinning ? { repeat: Infinity, duration: 0.8, ease: "linear" } : { duration: 0 }}
          className="block"
        >
          <RefreshCcw className="w-4 h-4" />
        </motion.span>
      </motion.button>

    </div>
  );
}
