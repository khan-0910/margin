"use client";
import NavigationTabs from "./header/NavigationTabs";
import BentoHome from "./BentoHome";
import { GradeNeededCard, MarksStats, ODCard, StreakCard } from "./Insights";
import ODHoursModal from "./ODHoursModal";
import GradesModal from "./Exams/GradesModal";
import AttendanceTabs from "./attendance/attendanceTabs";
import ExamsSubTabs from "./Exams/ExamSubsTab";
import MarksDisplay from "./Exams/marksDislay";
import ScheduleDisplay from "./Exams/SchduleDisplay";
import HostelSubTabs from "./Hostel/HostelSubsTab";
import MessDisplay from "./Hostel/messDisplay";
import LaundryDisplay from "./Hostel/LaundryDisplay";
import AttendanceSubTabs from "./attendance/AttendanceSubsTabs";
import CalendarView from "./attendance/CalendarView";
import { useState, useEffect } from "react";
import { useRef } from "react";
import LeaveDisplay from "./Hostel/LeaveDisplay";
import AllGradesDisplay from "./Exams/AllGradesDisplay";
import { API_BASE } from "./Main";
import MarksSubTab from "./Exams/MarksSubTab";
import ScheduleSubTab from "./Exams/ScheduleSubTab";
import { AnimatePresence, motion } from "framer-motion";
import AttendanceOverview from "../motion/AttendanceOverview";

const TAB_ORDER = ["home", "attendance", "exams", "hostel"];
const pageVariants = {
  enter: (d: number) => ({ opacity: 0, x: d * 8 }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d * -8 }),
};
const subVariants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 0 },
};

export default function DashboardContent({
  activeTab,
  setActiveTab,
  handleLogOutRequest,
  handleReloadRequest,
  GradesData,
  allGradesData,
  attendancePercentage,
  ODhoursData,
  ODhoursIsOpen,
  setODhoursIsOpen,
  GradesDisplayIsOpen,
  setGradesDisplayIsOpen,
  attendanceData,
  activeDay,
  setActiveDay,
  marksData,
  activeSubTab,
  setActiveSubTab,
  ScheduleData,
  hostelData,
  HostelActiveSubTab,
  setHostelActiveSubTab,
  activeAttendanceSubTab,
  setActiveAttendanceSubTab,
  calendarData,
  setCalender,
  setIsReloading,
  setProgressBar,
  setMessage,
  loginToVTOP,
  setAllGradesData,
  sethostelData,
  setGradesData,
  setScheduleData,
  handleLogin,
  moodleData,
  setMoodleData,
  IDs,
  setIDs,
  vitolData,
  setVitolData,
  settings,
  setSettings
}) {
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchEndX = useRef(0);
  const touchEndY = useRef(0);
  const hasMoved = useRef(false);

  const tabsOrder = ["home", "attendance", "exams", "hostel"];

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    hasMoved.current = false;
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    touchEndX.current = touch.clientX;
    touchEndY.current = touch.clientY;

    const diffX = Math.abs(touchStartX.current - touchEndX.current);
    const diffY = Math.abs(touchStartY.current - touchEndY.current);

    if (diffX > diffY && diffX > 10) hasMoved.current = true;
  };

  const handleTouchEnd = (e) => {
    if (!hasMoved.current) return;

    const diffX = touchStartX.current - touchEndX.current;
    const diffY = touchStartY.current - touchEndY.current;

    if (Math.abs(diffY) > Math.abs(diffX)) return;

    const target = e.target.closest("button, a, input, textarea, select, [data-prevent-swipe]");
    if (target) return;

    const scrollable = e.target.closest("[data-scrollable], [style*='overflow-x']");
    if (scrollable) return;

    if (Math.abs(diffX) < 75) return;

    const currentIndex = tabsOrder.indexOf(activeTab);
    if (diffX > 0 && currentIndex < tabsOrder.length - 1) {
      setActiveTab(tabsOrder[currentIndex + 1]);
    } else if (diffX < 0 && currentIndex > 0) {
      setActiveTab(tabsOrder[currentIndex - 1]);
    }
  };

  const handleAllGradesFetch = async () => {
    setIsReloading(true);
    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();

      const AllGradesRes = await fetch(`${API_BASE}/api/all-grades`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cookies: cookies, authorizedID, csrf }),
      });

      const AllGradesData = await AllGradesRes.json();
      setProgressBar((prev) => prev + 40);

      setAllGradesData(AllGradesData);
      localStorage.setItem("allGrades", JSON.stringify(AllGradesData));

      setMessage((prev) => prev + "\nAll grades reloaded");
      setProgressBar(100);
      setIsReloading(false);
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "All Grades fetch failed, check console.")
      );
      setProgressBar(0);
    }
  };

  const handleCalendarFetch = async (FncalendarType) => {
    setIsReloading(true);
    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();

      const calenderRes = await fetch(`${API_BASE}/api/calendar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cookies: cookies,
          authorizedID, csrf,
          type: FncalendarType || "ALL",
          semesterId: settings.currSemesterID
        }),
      });

      const CalenderRes = await calenderRes.json();
      setProgressBar((prev) => prev + 40);

      setCalender(CalenderRes);
      setSettings(prev => ({ ...prev, calendarType: FncalendarType || "ALL" }))
      localStorage.setItem("calender", JSON.stringify(CalenderRes));
      localStorage.setItem("settings", JSON.stringify({ ...settings, calendarType: FncalendarType }));

      setMessage((prev) => prev + "\nCalendar reloaded");
      setProgressBar(100);
      setIsReloading(false);
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "Calendar fetch failed, check console.")
      );
      setProgressBar(0);
    }
  };

  const handleFetchGrades = async () => {
    setIsReloading(true);
    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();

      const gradesRes = await fetch(`${API_BASE}/api/grades`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cookies, authorizedID, csrf, semesterId: settings.currSemesterID }),
      });

      const gradesData = await gradesRes.json();
      setProgressBar((prev) => prev + 40);

      setGradesData(gradesData);
      localStorage.setItem("grades", JSON.stringify(gradesData));

      setMessage((prev) => prev + "\nGrades reloaded");
      setProgressBar(100);
      setIsReloading(false);
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "Grades fetch failed, check console.")
      );
      setProgressBar(0);
    }
  };

  const handleHostelDetailsFetch = async () => {
    setIsReloading(true);
    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();

      const HostelRes = await fetch(`${API_BASE}/api/hostel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cookies: cookies, authorizedID, csrf }),
      });
      const HostelData = await HostelRes.json();
      setProgressBar((prev) => prev + 40);
      sethostelData(HostelData);
      localStorage.setItem("hostel", JSON.stringify(HostelData));
      setMessage((prev) => prev + "\nHostel details reloaded");
      setProgressBar(100);
      setIsReloading(false);
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "Hostel details fetch failed, check console.")
      );
      setProgressBar(0);
    }
  };

  const handleScheduleFetch = async () => {
    setIsReloading(true);
    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();

      const ScheduleRes = await fetch(`${API_BASE}/api/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cookies: cookies, authorizedID, csrf, semesterId: settings.currSemesterID }),
      });
      const ScheduleData = await ScheduleRes.json();
      setProgressBar((prev) => prev + 40);
      setScheduleData(ScheduleData);
      localStorage.setItem("schedule", JSON.stringify(ScheduleData));
      setMessage((prev) => prev + "\nSchedule reloaded");
      setProgressBar(100);
      setIsReloading(false);
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "Schedule fetch failed, check console.")
      );
      setProgressBar(0);
    }
  };

  const handleFetchMoodle = async (username = IDs.MoodleUsername, pass = IDs.MoodlePassword) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setIsReloading(true);
    setProgressBar(20);
    setMessage("Fetching Moodle data...");
    try {
      const moodleRes = await fetch(`${API_BASE}/api/lms-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, pass }),
      });

      const moodleData = await moodleRes.json();
      setProgressBar((prev) => prev + 40);

      const prevData = JSON.parse(localStorage.getItem("moodleData") || "[]");

      const mergedData = moodleData.map(item => {
        const prevItem = prevData.find(p => p.url === item.url);
        return {
          ...item,
          hidden: prevItem?.hidden ?? false,
        };
      });

      setMoodleData(mergedData);
      localStorage.setItem("moodleData", JSON.stringify(mergedData));

      setMessage((prev) => prev + "\nMoodle Data fetched ");
      setProgressBar(100);
      setIsReloading(false);
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "Moodle Data fetch failed, check console.")
      );
      setProgressBar(0);
    }
  };

  const prevTab = useRef(activeTab);
  const dir = TAB_ORDER.indexOf(activeTab) >= TAB_ORDER.indexOf(prevTab.current) ? 1 : -1;
  useEffect(() => { prevTab.current = activeTab; }, [activeTab]);

  return (
    <div
      className="w-full mx-auto overflow-x-clip"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <NavigationTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        handleLogOutRequest={handleLogOutRequest}
        handleReloadRequest={handleReloadRequest}
        currSemesterID={settings.currSemesterID}
        setCurrSemesterID={(val: string) => {
          setSettings(prev => ({ ...prev, currSemesterID: val }))
          localStorage.setItem("settings", JSON.stringify({ ...settings, currSemesterID: val }))
        }
        }
        handleLogin={handleLogin}
        setIsReloading={setIsReloading}
        username={IDs.VtopUsername}
        password={IDs.VtopPassword}
        setPassword={(val: string[]) =>{
          setIDs(prev => ({ ...prev, VtopUsername: val[0], VtopPassword: val[1] }))
          localStorage.setItem("IDs", JSON.stringify({ ...IDs, VtopUsername: val[0], VtopPassword: val[1]}))
        }
        }
        settings={settings}
        setSettings={setSettings}
      />

      <div className="max-w-6xl mx-auto min-h-screen pb-16 md:px-6 text-ink-1">
        {ODhoursIsOpen && (
          <ODHoursModal
            ODhoursData={ODhoursData}
            onClose={() => setODhoursIsOpen(false)}
          />
        )}

        {GradesDisplayIsOpen && (
          <GradesModal
            GradesData={GradesData}
            marksData={marksData}
            onClose={() => setGradesDisplayIsOpen(false)}
            handleFetchGrades={handleFetchGrades}
            attendance={attendanceData.attendance}
          />
        )}

        <AnimatePresence mode="wait" custom={dir} initial={false}>
        {activeTab === "home" && attendanceData?.attendance && (
          <motion.div key="home" custom={dir} variants={pageVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <BentoHome
              attendance={attendanceData.attendance}
              attendancePercentage={attendancePercentage}
              hostelData={hostelData}
              setActiveTab={setActiveTab}
              ScheduleData={ScheduleData}
              setActiveSubTab={setActiveSubTab}
              calendars={calendarData?.calendars}
            />
          </motion.div>
        )}
        {activeTab === "attendance" && attendanceData?.attendance && (
          <motion.div key="attendance" custom={dir} variants={pageVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <AttendanceSubTabs
              activeSubTab={activeAttendanceSubTab}
              setActiveAttendanceSubTab={setActiveAttendanceSubTab}
            />

            <AnimatePresence mode="wait" initial={false}>
            {activeAttendanceSubTab === "attendance" && (
              <motion.div key="att" variants={subVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
                <AttendanceOverview attendance={attendanceData.attendance} />
                <AttendanceTabs
                  data={attendanceData}
                  activeDay={activeDay}
                  setActiveDay={setActiveDay}
                  calendars={calendarData.calendars}
                  decimalValues={settings.decimalValues}
                />
                <div className="mt-4 grid grid-cols-1 gap-3 px-3 sm:grid-cols-3 md:px-0">
                  <div className="min-w-0 sm:col-span-2"><StreakCard attendance={attendanceData.attendance} /></div>
                  <ODCard ODhoursData={ODhoursData} setODhoursIsOpen={setODhoursIsOpen} />
                </div>
              </motion.div>
            )}

            {activeAttendanceSubTab === "calendar" && (
              <motion.div key="cal" variants={subVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
                <CalendarView
                  calendars={calendarData.calendars}
                  calendarType={settings.calendarType}
                  handleCalendarFetch={handleCalendarFetch}
                />
                <CalendarTabWrapper
                  calendarType={settings.calendarType}
                  handleCalendarFetch={handleCalendarFetch}
                />
              </motion.div>
            )}
            </AnimatePresence>
          </motion.div>
        )}

        {activeTab === "exams" && marksData && (
          <motion.div key="exams" custom={dir} variants={pageVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <ExamsSubTabs
              activeSubTab={activeSubTab}
              setActiveSubTab={setActiveSubTab}
            />
            <AnimatePresence mode="wait" initial={false}>
            <motion.div key={activeSubTab} variants={subVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
            {activeSubTab === "marks" && (
              <>
                <MarksStats
                  marksData={marksData}
                  CGPAHidden={settings.CGPAHidden}
                  setCGPAHidden={(val: boolean) => {
                    setSettings(prev => ({ ...prev, CGPAHidden: val }))
                    localStorage.setItem("settings", JSON.stringify({ ...settings, CGPAHidden: val }))
                  }}
                  setGradesDisplayIsOpen={setGradesDisplayIsOpen}
                />
                <GradeNeededCard marksData={marksData} />
                <MarksSubTab data={marksData} moodleData={moodleData} handleFetchMoodle={handleFetchMoodle} setMoodleData={setMoodleData} IDs={IDs} />
              </>
            )}
            {activeSubTab === "schedule" && <ScheduleSubTab data={ScheduleData} handleScheduleFetch={handleScheduleFetch} />}
            {activeSubTab === "grades" && <AllGradesDisplay data={allGradesData} handleAllGradesFetch={handleAllGradesFetch} CGPA={marksData.cgpa} attendance={attendanceData.attendance} />}
            </motion.div>
            </AnimatePresence>
          </motion.div>
        )}

        {activeTab === "hostel" && (
          <motion.div key="hostel" custom={dir} variants={pageVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <HostelSubTabs
              HostelActiveSubTab={HostelActiveSubTab}
              setHostelActiveSubTab={setHostelActiveSubTab}
            />
            <AnimatePresence mode="wait" initial={false}>
            <motion.div key={HostelActiveSubTab} variants={subVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
            {HostelActiveSubTab === "mess" && <MessDisplay hostelData={hostelData} handleHostelDetailsFetch={handleHostelDetailsFetch} />}
            {HostelActiveSubTab === "laundry" && <LaundryDisplay hostelData={hostelData} handleHostelDetailsFetch={handleHostelDetailsFetch} />}
            {HostelActiveSubTab === "leave" && <LeaveDisplay leaveData={hostelData.leaveHistory} handleHostelDetailsFetch={handleHostelDetailsFetch} />}
            </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function CalendarTabWrapper({ calendarType, handleCalendarFetch }) {
  const CALENDAR_TYPES = {
    ALL: "General Semester",
    ALL02: "General Flexible",
    ALL03: "General Freshers",
    ALL05: "General LAW",
    ALL06: "Flexible Freshers",
    ALL08: "Cohort LAW",
    ALL11: "Flexible Research",
    WEI: "Weekend Intra Semester",
  };

  const [selectedType, setSelectedType] = useState(calendarType || "ALL");

  function handleSubmitCalendarType() {
    handleCalendarFetch(selectedType);
  }

  return (
    <div className="flex flex-col items-center justify-center gap-5 p-6 text-center">
      <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 midnight:text-gray-100">
        Select Calendar Type
      </h2>

      <select
        value={selectedType}
        onChange={(e) => setSelectedType(e.target.value)}
        className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 
                   dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100
                   midnight:bg-surface-1 midnight:text-gray-100
                   focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
      >
        {Object.entries(CALENDAR_TYPES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <button
        onClick={handleSubmitCalendarType}
        className="px-6 py-2 rounded-md font-medium text-on-accent font-semibold bg-blue-600 hover:bg-blue-700 
                   dark:bg-blue-500 dark:hover:bg-blue-600
                   data-[theme=midnight]:bg-blue-500 data-[theme=midnight]:hover:bg-blue-600
                   transition-colors duration-150"
      >
        Submit
      </button>
    </div>
  );
}
