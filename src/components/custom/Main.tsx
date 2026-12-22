'use client';
import { useState, useEffect, useRef } from "react";
import RefreshLine, { doneLine } from "./RefreshLine";
import LoginForm from "./loginForm";
import DashboardContent from "./Dashboard";
import Footer from "./footer/Footer";
import config from "../../../config.json";
import { attendanceRes, ODListItem, ODListRaw } from "@/types/data/attendance";
import { AllGradesRes } from "@/types/data/allgrades";
import { loadActivityTree, saveActivityTree } from "@/lib/activit-tree";
import demoData from '../../app/demoData.json';
import Wordmark from '../brand/Wordmark';
import { AnimatePresence, motion } from "framer-motion";

import { BASE_PATH } from "@/lib/basePath";

// VTOP data comes from Margin's own API routes (src/app/api), served from the same site.
export const API_BASE = BASE_PATH;
// Moodle and file storage still use the UniCC server; they are optional extras.
export const UNICC_API = "https://api-unicc.arya22.dev";

// POST JSON with a timeout and readable errors (Safari only says "Load failed" otherwise).
export async function postJSON(path: string, body: unknown, timeoutMs = 60000): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    let data: any = null;
    try { data = await res.json(); } catch { /* not JSON */ }
    if (!res.ok && !data) throw new Error(`Server error (${res.status}) on ${path}`);
    return data;
  } catch (err: any) {
    if (err?.name === "AbortError") throw new Error("VTOP took too long to respond. Try again in a minute.");
    if (err instanceof TypeError) throw new Error("Couldn't reach the server. Check your connection and try again.");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export type settings = {
  decimalValues: boolean;
  CGPAHidden: boolean;
  attendancePercentageOrString: "percentage" | "str";
  currSemesterID: string;
  calendarType: "ALL" | "ALL02" | "ALL03" | "ALL05" | "ALL06" | "ALL08" | "ALL11" | "WEI";
  loadingScreen: boolean;
  autoReload?: {
    isOn: boolean;
    times: string[];
    lastReloadTime: string | null;
  }
}

type IDs = {
  VtopUsername: string;
  VtopPassword: string;
  MoodleUsername: string;
  MoodlePassword: string;
}

const defaultSettings: settings = {
  decimalValues: false,
  CGPAHidden: false,
  attendancePercentageOrString: "percentage",
  currSemesterID: config.semesterIDs[config.semesterIDs.length - 2],
  calendarType: "ALL",
  loadingScreen: false,
  autoReload: {
    isOn: false,
    times: ["11:59", "18:00"],
    lastReloadTime: null,
  }
};

const defaultIDs: IDs = {
  VtopUsername: "",
  VtopPassword: "",
  MoodleUsername: "",
  MoodlePassword: "",
}

export default function LoginPage() {
  // --- State Management ---
  const [IDs, setIDs] = useState<IDs>(defaultIDs);
  const [message, setMessage] = useState<string>("");
  const [attendanceData, setAttendanceData] = useState<attendanceRes | null>({});
  const [marksData, setMarksData] = useState<object>({});
  const [GradesData, setGradesData] = useState<object>({});
  const [AllGradesData, setAllGradesData] = useState<AllGradesRes>({});
  const [ScheduleData, setScheduleData] = useState<object>({});
  const [hostelData, sethostelData] = useState<object>({});
  const [Calender, setCalender] = useState<object>({});
  const [activeDay, setActiveDay] = useState<string>("");
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>("home");
  const [attendancePercentage, setattendancePercentage] = useState<object>({});
  const [ODhoursData, setODhoursData] = useState<object>({});
  const [ODhoursIsOpen, setODhoursIsOpen] = useState<boolean>(false);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [GradesDisplayIsOpen, setGradesDisplayIsOpen] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<string>("marks");
  const [HostelActiveSubTab, setHostelActiveSubTab] = useState<string>("mess");
  const [activeAttendanceSubTab, setActiveAttendanceSubTab] = useState<string>("attendance");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [progressBar, setProgressBar] = useState<number>(0);
  const [moodleData, setMoodleData] = useState([]);
  const [vitolData, setVitolData] = useState([]);
  const [isAPIworking, setIsAPIworking] = useState<boolean>(false);
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [settings, setSettings] = useState<settings>(defaultSettings);
  const hasCheckedAutoReload = useRef<boolean>(false);

  useEffect(() => {
    const day = new Date().toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
    setActiveDay(day);

    const checkAPIStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/status`);
        const data = await res.json();
        setIsAPIworking(data.text === "API is working" ? false : true);
      } catch (err) {
        setIsAPIworking(true);
      }
    }
    checkAPIStatus();
  }, []);

  function setAttendanceAndOD(attendance: attendanceRes): void {
    setAttendanceData(attendance);
    let totalClass = 0;
    let attendedClasses = 0;
    attendance.attendance?.forEach(course => {
      totalClass += course.totalClasses || 0;
      attendedClasses += course.attendedClasses || 0;
    });
    setattendancePercentage({ "percentage": Math.round(attendedClasses * 10000 / totalClass) / 100, "str": `${attendedClasses}/${totalClass}` });

    let ODList: ODListRaw = {};
    attendance.attendance.forEach(course => {
      if (!course.viewLink || !Array.isArray(course.viewLink)) return;

      course.viewLink.forEach(day => {
        if (day.status === "On Duty") {
          if (!ODList[day.date]) {
            ODList[day.date] = [];
          }
          let hours = course.slotName.startsWith("L") ? 2 : 1;
          ODList[day.date].push({
            title: course.courseTitle,
            type: course.slotName.startsWith("L") ? "LAB" : "TH",
            hours
          });
        }
      });
    });
    const formattedList: ODListItem[] = Object.entries(ODList)
      .map(([date, courses]) => ({
        date,
        courses,
        total: courses.reduce((sum, c) => sum + c.hours, 0)
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setODhoursData(formattedList);
  }

  // --- Effects ---
  useEffect(() => {
    const storedAttendance = localStorage.getItem("attendance");
    const storedMarks = localStorage.getItem("marks");
    const storedGrades = localStorage.getItem("grades");
    const storedAllGrades = localStorage.getItem("allGrades");
    const storedUsername = localStorage.getItem("username");
    const storedPassword = localStorage.getItem("password");
    const storedMoodleUsername = localStorage.getItem("moodle_username");
    const storedMoodlePassword = localStorage.getItem("moodle_password");
    const storedSchedule = localStorage.getItem("schedule");
    const storedHoste = localStorage.getItem("hostel");
    const calendar = localStorage.getItem("calender");
    const MoodleData = localStorage.getItem("moodleData");
    const VitolData = localStorage.getItem("vitolData");
    const settings = localStorage.getItem("settings");
    const IDs = localStorage.getItem("IDs");

    const parsedStoredAttendance: attendanceRes | null = storedAttendance ? JSON.parse(storedAttendance) : null;
    if (parsedStoredAttendance && parsedStoredAttendance.attendance) {
      setAttendanceAndOD(parsedStoredAttendance);
    }
    if (storedMarks) setMarksData(JSON.parse(storedMarks));
    if (storedSchedule) setScheduleData(JSON.parse(storedSchedule));
    if (storedGrades) setGradesData(JSON.parse(storedGrades));
    if (storedAllGrades) setAllGradesData(JSON.parse(storedAllGrades));
    if (storedHoste) sethostelData(JSON.parse(storedHoste));
    if (calendar) setCalender(JSON.parse(calendar));
    if (MoodleData) setMoodleData(JSON.parse(MoodleData));
    if (VitolData) setVitolData(JSON.parse(VitolData));
    setIDs({
      VtopUsername: storedUsername || "",
      VtopPassword: storedPassword || "",
      MoodleUsername: storedMoodleUsername || "",
      MoodlePassword: storedMoodlePassword || ""
    })
    if (IDs) setIDs(JSON.parse(IDs));
    if (settings) {
      const parsedSettings = JSON.parse(settings);
      setSettings({
        ...defaultSettings,
        ...parsedSettings
      });
    }
    setIsLoggedIn((storedUsername && storedPassword) || (JSON.parse(IDs)?.VtopUsername && JSON.parse(IDs)?.VtopPassword) ? true : false);
    setTimeout(() => setIsLoading(false), 300);
  }, []);

  const loginToVTOP = async (retry = false) => {
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setProgressBar(10);
      setMessage("Signing in to VTOP");
      const data = await postJSON("/api/login", {
        username: IDs.VtopUsername,
        password: IDs.VtopPassword,
      });

      if (data.message?.includes("Invalid Captcha") && !retry) {
        console.warn("Invalid Captcha. Retrying once...");
        return await loginToVTOP(true);
      }

      if (!data.success || !data.authorizedID || !data.cookies)
        throw new Error(data.message || "Login failed.");

      setMessage("Loading your data");
      setProgressBar((prev) => prev + 30);

      return {
        cookies: data.cookies,
        authorizedID: data.authorizedID,
        csrf: data.csrf,
      };
    } catch (err: any) {
      throw err;
    }
  };

  const handleLogin = async (currSemesterID = config.semesterIDs[config.semesterIDs.length - 2]) => {
    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();
      localStorage.setItem("IDs", JSON.stringify(IDs));

      // Each section is fetched independently; one failing section no longer discards the rest.
      const semBody = { cookies, authorizedID, csrf, semesterId: currSemesterID };
      const failed: string[] = [];
      const section = async (path: string, body: unknown, label: string, step: number) => {
        try {
          const j = await postJSON(path, body);
          if (!j || j.error || j.success === false) throw new Error(j?.error || j?.message || "failed");
          setProgressBar(prev => prev + step);
          return j;
        } catch (e) {
          console.error(path, e);
          failed.push(label);
          return null;
        }
      };
      const [att, gradesRes, ScheduleRes, HostelRes, calenderRes, allGradesRes] = await Promise.all([
        section("/api/attendance", semBody, "attendance", 10),
        section("/api/grades", semBody, "grades", 5),
        section("/api/schedule", semBody, "exam schedule", 5),
        section("/api/hostel", { cookies, authorizedID, csrf }, "hostel", 5),
        section("/api/calendar", { ...semBody, type: settings.calendarType || "ALL" }, "calendar", 5),
        section("/api/all-grades", { cookies, authorizedID, csrf }, "grade history", 10),
      ]);
      if (!att?.attRes) throw new Error("Signed in, but attendance couldn't be loaded. Try again.");
      const { attRes, marksRes } = att;


      setAttendanceAndOD(attRes);
      setMarksData(marksRes);
      localStorage.setItem("attendance", JSON.stringify(attRes));
      localStorage.setItem("marks", JSON.stringify(marksRes));
      if (gradesRes) { setGradesData(gradesRes); localStorage.setItem("grades", JSON.stringify(gradesRes)); }
      if (allGradesRes) { setAllGradesData(allGradesRes); localStorage.setItem("allGrades", JSON.stringify(allGradesRes)); }
      if (ScheduleRes) { setScheduleData(ScheduleRes); localStorage.setItem("schedule", JSON.stringify(ScheduleRes)); }
      if (HostelRes) { sethostelData(HostelRes); localStorage.setItem("hostel", JSON.stringify(HostelRes)); }
      if (calenderRes) { setCalender(calenderRes); localStorage.setItem("calender", JSON.stringify(calenderRes)); }

      setMessage(doneLine(failed));
      setProgressBar(100);
      setIsLoggedIn(true);
      setIsReloading(false);

      const tree = loadActivityTree();
      tree.increment();
      saveActivityTree(tree);

      return true;
    } catch (err) {
      console.error(err);
      setMessage(
        (err instanceof Error ? err.message : "Login failed")
      );
      setProgressBar(0);
      throw err;
    }
  };

  // --- Event Handlers ---
  const handleReloadRequest = async () => {
    if (demoMode) {
      // Demo data is local; pretend to sync instead of logging in with fake credentials.
      setIsReloading(true);
      setProgressBar(40);
      setMessage("");
      await new Promise(r => setTimeout(r, 800));
      setProgressBar(100);
      setMessage("Sample data, sign in to refresh yours");
      setIsReloading(false);
      return;
    }
    setIsReloading(true);
    setProgressBar(10);
    setMessage("");
    localStorage.setItem("IDs", JSON.stringify(IDs));

    try {
      const { cookies, authorizedID, csrf } = await loginToVTOP();

      const coreTask = postJSON("/api/attendance", {
        cookies,
        authorizedID,
        csrf,
        semesterId: settings.currSemesterID || config.semesterIDs[config.semesterIDs.length - 2],
      }).then(async j => {
        if (!j?.attRes) throw new Error(j?.error || "Attendance couldn't be loaded. Try again.");
        const { attRes, marksRes } = j;
        setAttendanceAndOD(attRes);
        setMarksData(marksRes);
        localStorage.setItem("attendance", JSON.stringify(attRes));
        localStorage.setItem("marks", JSON.stringify(marksRes));
        setProgressBar(prev => prev + 30);
      });

      const failed: string[] = [];
      const tasks: Promise<void>[] = [coreTask];
      const moodleUsername = IDs.MoodleUsername;
      const moodlePassword = IDs.MoodlePassword;

      if (moodleUsername && moodlePassword) {
        tasks.push(
          (async () => {
           try {
            const res = await fetch(`${UNICC_API}/api/lms-data`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                username: moodleUsername,
                pass: moodlePassword,
              }),
            });

            const moodleData = await res.json();
            const prevData = JSON.parse(localStorage.getItem("moodleData") || "[]");

            const merged = moodleData.map(item => {
              const prevItem = prevData.find(p => p.url === item.url);
              return {
                ...item,
                hidden: prevItem?.hidden ?? false,
              };
            });

            setMoodleData(merged);
            localStorage.setItem("moodleData", JSON.stringify(merged));
            setProgressBar(prev => prev + 20);
           } catch (e) {
            console.error("moodle", e);
            failed.push("Moodle");
           }
          })()
        );
      }

      // tasks.push(
      //   (async () => {
      //     const res = await fetch(`${API_BASE}/api/grades`, {
      //       method: "POST",
      //       headers: { "Content-Type": "application/json" },
      //       body: JSON.stringify({ cookies, authorizedID, csrf, semesterId: settings.currSemesterID }),
      //     });
      //     const GradesData = await res.json();
      //     setGradesData(GradesData);
      //     localStorage.setItem("grades", JSON.stringify(GradesData));
      //     setMessage(prev => prev + "\nGrades data fetched");
      //     setProgressBar(prev => prev + 20);
      //   })()
      // )

      // tasks.push(
      //   (async () => {
      //     const res = await fetch(`${API_BASE}/api/schedule`, {
      //       method: "POST",
      //       headers: { "Content-Type": "application/json" },
      //       body: JSON.stringify({ cookies: cookies, authorizedID, csrf, semesterId: settings.currSemesterID || config.semesterIDs[config.semesterIDs.length - 2] }),
      //     })
      //     const scheduleData = await res.json();
      //     setScheduleData(scheduleData);
      //     localStorage.setItem("schedule", JSON.stringify(scheduleData));
      //     setMessage(prev => prev + "\nSchedule data fetched");
      //     setProgressBar(prev => prev + 20);
      //   })()
      // )
      await Promise.all(tasks);

      const nowISO = new Date().toISOString();
      setSettings(prev => {
        const updated: settings = {
          ...prev,
          autoReload: {
            isOn: prev.autoReload?.isOn ?? false,
            times: prev.autoReload?.times ?? ["11:59", "18:00"],
            lastReloadTime: nowISO,
          },
        };
        localStorage.setItem("settings", JSON.stringify(updated));
        return updated;
      });

      setMessage(doneLine(failed));
      setProgressBar(100);
      setIsLoggedIn(true);
      setIsReloading(false);

    } catch (err) {
      console.error(err);
      setMessage(err instanceof Error && /login|password|captcha/i.test(err.message) ? `Sign-in failed: ${err.message}` : err instanceof Error ? err.message : "Refresh failed");
      setProgressBar(0);
      setIsReloading(false);
    }
  };

  const handleLogOutRequest = () => {
    setIsLoggedIn(false);
    setIDs(defaultIDs);

    const keysToKeep = ["theme", "activityTree", "settings"];

    const saved: Record<string, string | null> = {};
    keysToKeep.forEach((key) => {
      saved[key] = localStorage.getItem(key);
    });

    localStorage.clear();

    keysToKeep.forEach((key) => {
      if (saved[key] !== null) {
        localStorage.setItem(key, saved[key]!);
      }
    });

    setAttendanceData({});
    setMarksData({});
    setGradesData({});
    setScheduleData({});
    setMessage("");
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!IDs.VtopUsername || !IDs.VtopPassword) {
      return alert("Enter your registration number and password");
    }
    handleLogin();
  };

  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  // --- Auto-Reload Check on App Open ---
  useEffect(() => {
    if (isLoading || hasCheckedAutoReload.current || isReloading || !isLoggedIn || demoMode) {
      return;
    }

    if (isOffline || (typeof navigator !== "undefined" && !navigator.onLine)) {
      return;
    }

    if (!IDs.VtopUsername || !IDs.VtopPassword) {
      return;
    }

    const autoReload = settings.autoReload;
    if (!autoReload?.isOn || !Array.isArray(autoReload.times) || autoReload.times.length === 0) {
      return;
    }

    const now = new Date();
    let mostRecentScheduledTime: number | null = null;

    for (const timeStr of autoReload.times) {
      const [hours, minutes] = timeStr.split(":").map(Number);
      if (isNaN(hours) || isNaN(minutes)) continue;

      const scheduled = new Date(now);
      scheduled.setHours(hours, minutes, 0, 0);

      if (now.getTime() < scheduled.getTime()) {
        scheduled.setDate(scheduled.getDate() - 1);
      }

      const scheduledMs = scheduled.getTime();
      if (mostRecentScheduledTime === null || scheduledMs > mostRecentScheduledTime) {
        mostRecentScheduledTime = scheduledMs;
      }
    }

    if (mostRecentScheduledTime !== null) {
      const lastReload = autoReload.lastReloadTime
        ? new Date(autoReload.lastReloadTime).getTime()
        : 0;

      if (!lastReload || isNaN(lastReload) || lastReload < mostRecentScheduledTime) {
        hasCheckedAutoReload.current = true;
        handleReloadRequest();
      } else {
        hasCheckedAutoReload.current = true;
      }
    }
  }, [isLoading, isLoggedIn, IDs, settings, isReloading, isOffline, demoMode]);

  const handleDemoClick = () => {
    setDemoMode(true);
    setIDs({
      VtopUsername: demoData.username,
      VtopPassword: demoData.password,
      MoodleUsername: "",
      MoodlePassword: ""
    });

    setSettings(defaultSettings);
    setAttendanceAndOD(demoData.attendance as any);
    setMarksData(demoData.marks);
    setGradesData(demoData.grades);
    setAllGradesData(demoData.allGrades);
    setScheduleData(demoData.schedule);
    sethostelData(demoData.hostel);
    setCalender(demoData.calender);
    setIsLoggedIn(true);
  }


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-5">
          <p className="text-[32px] font-bold tracking-[-0.03em] text-ink-1">Margin<span className="text-[var(--marker)]">.</span></p>
          <div className="h-1 w-28 overflow-hidden rounded-full bg-blue-300/20">
            <motion.div
              className="h-full w-1/3 rounded-full bg-blue-300"
              animate={{ x: ["-100%", "300%"] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className={`min-h-screen flex flex-col text-ink-1 ${isLoggedIn || demoMode ? "pb-[calc(env(safe-area-inset-bottom)+3.5rem)] md:pb-0" : ""}`}
    >
      {isAPIworking && !isOffline && (
        <div className="w-full bg-butter text-butter-ink text-center py-2 text-sm">
          Can’t reach the data service right now. Your saved data is shown, try refreshing later
        </div>
      )}

      {(!isLoggedIn && !demoMode) && (
        <div className="flex-grow flex">
          <LoginForm
            username={IDs.VtopUsername}
            setUsername={(val: string) =>
              setIDs(prev => ({ ...prev, VtopUsername: val }))
            }
            password={IDs.VtopPassword}
            setPassword={(val: string) =>
              setIDs(prev => ({ ...prev, VtopPassword: val }))
            }
            message={message}
            handleFormSubmit={handleFormSubmit}
            progressBar={progressBar}
            handleDemoClick={handleDemoClick}
          />
        </div>
      )}

      {(isLoggedIn || demoMode) && (
        <>
          {/* <div className="w-full bg-butter text-butter-ink text-center py-2 text-sm">
        After the recent VTOP update the data service is not working properly
      </div> */}
          {isOffline && <div className="w-full bg-butter text-butter-ink text-center py-2 text-sm">
            You’re offline. Showing your last saved data
          </div>}
          {demoMode && <div className="w-full border-b border-line py-2 text-center text-xs text-ink-2">
            Demo mode, sample data from a made-up student
          </div>}
          <DashboardContent
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            handleLogOutRequest={handleLogOutRequest}
            handleReloadRequest={handleReloadRequest}
            GradesData={GradesData}
            allGradesData={AllGradesData}
            attendancePercentage={attendancePercentage}
            ODhoursData={ODhoursData}
            ODhoursIsOpen={ODhoursIsOpen}
            setODhoursIsOpen={setODhoursIsOpen}
            GradesDisplayIsOpen={GradesDisplayIsOpen}
            setGradesDisplayIsOpen={setGradesDisplayIsOpen}
            attendanceData={attendanceData}
            activeDay={activeDay}
            setActiveDay={setActiveDay}
            marksData={marksData}
            activeSubTab={activeSubTab}
            setActiveSubTab={setActiveSubTab}
            ScheduleData={ScheduleData}
            hostelData={hostelData}
            HostelActiveSubTab={HostelActiveSubTab}
            setHostelActiveSubTab={setHostelActiveSubTab}
            activeAttendanceSubTab={activeAttendanceSubTab}
            setActiveAttendanceSubTab={setActiveAttendanceSubTab}
            calendarData={Calender}
            setCalender={setCalender}
            setIsReloading={setIsReloading}
            setProgressBar={setProgressBar}
            setMessage={setMessage}
            loginToVTOP={loginToVTOP}
            setAllGradesData={setAllGradesData}
            sethostelData={sethostelData}
            setGradesData={setGradesData}
            setScheduleData={setScheduleData}
            handleLogin={handleLogin}
            moodleData={moodleData}
            setMoodleData={setMoodleData}
            IDs={IDs}
            setIDs={setIDs}
            vitolData={vitolData}
            setVitolData={setVitolData}
            settings={settings}
            setSettings={setSettings}
          />
        </>
      )}

      {(isLoggedIn || demoMode) && <RefreshLine busy={isReloading} text={message} progress={progressBar} onDone={() => setMessage("")} />}
      <Footer isLoggedIn={isLoggedIn} />
    </motion.div>
  );
}
