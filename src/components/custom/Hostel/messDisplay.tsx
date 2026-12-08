"use client";
import { asset } from "@/lib/basePath";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import SegmentedTabs from "../../motion/SegmentedTabs";

const fmt = (h: number) => `${Math.floor(h) > 12 ? Math.floor(h) - 12 : Math.floor(h)}:${h % 1 ? "30" : "00"}`;

const MEALS = [
  { key: "Breakfast", label: "Breakfast", from: 7, to: 9.5 },
  { key: "Lunch", label: "Lunch", from: 12, to: 14.5 },
  { key: "Snacks", label: "Snacks", from: 16.5, to: 18 },
  { key: "Dinner", label: "Dinner", from: 19, to: 21.5 },
] as const;


const messLinks = {
  Male: {
    "Non Veg":
      "https://kanishka-developer.github.io/unmessify/json/en/VITC-M-N.json",
    Veg: "https://kanishka-developer.github.io/unmessify/json/en/VITC-M-V.json",
    Special:
      "https://kanishka-developer.github.io/unmessify/json/en/VITC-M-S.json",
  },
  Female: {
    "Non Veg":
      "https://kanishka-developer.github.io/unmessify/json/en/VITC-W-N.json",
    Veg: "https://kanishka-developer.github.io/unmessify/json/en/VITC-W-V.json",
    Special:
      "https://kanishka-developer.github.io/unmessify/json/en/VITC-W-S.json",
  },
};

const fullToShortDay = {
  Monday: "MON",
  Tuesday: "TUE",
  Wednesday: "WED",
  Thursday: "THU",
  Friday: "FRI",
  Saturday: "SAT",
  Sunday: "SUN",
};

const shortToFullDay = Object.fromEntries(
  Object.entries(fullToShortDay).map(([full, short]) => [short, full])
);

export default function MessDisplay({ hostelData, handleHostelDetailsFetch }) {
  if (!hostelData.hostelInfo?.isHosteller) {
    return (
      <p className="py-12 text-center text-sm text-ink-3">
        You are not a hosteller. / Reload Data{" "}
        <button onClick={handleHostelDetailsFetch} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
          <span className="text-sm font-semibold">Refresh</span>
        </button>
      </p>
    )
  }

  const normalizeGender = (g) =>
    g?.toLowerCase() === "male" ? "Male" : "Female";

  const normalizeType = (t) => {
    const map = {
      VEG: "Veg",
      NON: "Non Veg",
      SPECIAL: "Special",
    };
    return map[t?.toUpperCase()] || "Veg";
  };

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

  const [gender, setGender] = useState(
    normalizeGender(hostelData.hostelInfo?.gender.toUpperCase()) || "Male"
  );
  const [type, setType] = useState(
    normalizeType(hostelData.hostelInfo?.messInfo.toUpperCase()) || "Veg"
  );
  const [menu, setMenu] = useState([]);
  const [activeDay, setActiveDay] = useState(today);
  const isToday = activeDay === today;
  const nowH = new Date().getHours() + new Date().getMinutes() / 60;

  const shortDays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

  async function fetchMenuWithCache(gender, type, setMenu) {
    const fileName = `VITC-${gender[0].toUpperCase()}-${type[0].toUpperCase()}.json`;
    const localUrl = asset(`/mess/${fileName}`);
    const remoteUrl = messLinks[gender][type];

    try {
      const cached = localStorage.getItem(fileName);
      if (cached) {
        const parsed = JSON.parse(cached);
        setMenu(parsed.list || []);
      }
    } catch (err) {
      console.warn("LocalStorage read failed:", err);
    }

    if (!localStorage.getItem(fileName)) {
      try {
        const res = await fetch(localUrl);
        const data = await res.json();
        setMenu(data.list || []);
        localStorage.setItem(fileName, JSON.stringify(data));
      } catch (err) {
        console.error("Error loading from public folder:", err);
      }
    }

    fetch(remoteUrl, { cache: "no-store" })
      .then(res => res.json())
      .then(data => {
        setMenu(data.list || []);
        localStorage.setItem(fileName, JSON.stringify(data));
      })
      .catch(err => {
        console.warn("Remote fetch failed, keeping cached:", err);
      });
  }

  useEffect(() => {
    fetchMenuWithCache(gender, type, setMenu);
  }, [gender, type]);

  const todayMenu = menu.find((day) => day.Day === activeDay);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 md:px-0">
        <div>
          <h2 className="text-2xl text-ink-1">Mess menu</h2>
          <p className="mt-1 text-xs text-ink-3">
            From{" "}
            <a href="http://kaffeine.tech/unmessify" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink-1">
              Unmessify
            </a>
          </p>
        </div>
        <div className="flex gap-2">
          <select aria-label="Mess" value={gender} onChange={(e) => setGender(e.target.value)} className="h-9 rounded-[10px] border border-line bg-surface-1 px-3 text-sm text-ink-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
            <option value="Male">Men's mess</option>
            <option value="Female">Women's mess</option>
          </select>
          <select aria-label="Menu type" value={type} onChange={(e) => setType(e.target.value)} className="h-9 rounded-[10px] border border-line bg-surface-1 px-3 text-sm text-ink-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
            <option value="Veg">Veg</option>
            <option value="Non Veg">Non-veg</option>
            <option value="Special">Special</option>
          </select>
        </div>
      </div>

      <div data-scrollable className="no-scrollbar mt-5 flex overflow-x-auto px-3 md:px-0">
        <SegmentedTabs
          size="sm"
          className="w-max"
          value={activeDay}
          onChange={setActiveDay}
          options={shortDays.map((short) => ({ value: shortToFullDay[short], label: short.charAt(0) + short.slice(1).toLowerCase() }))}
        />
      </div>

      {todayMenu ? (
        <div className="px-3 md:px-0 pb-6">
          <p className="mb-3 mt-6 text-sm text-ink-2">{todayMenu.Day}</p>

          <motion.div
            key={`${activeDay}-${gender}-${type}`}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3"
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
          >
            {MEALS.map((m) => {
              const isNow = isToday && m.from <= nowH && nowH < m.to;
              return (
                <motion.div
                  key={m.key}
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } } }}
                  className={`card-soft relative p-5 text-ink-1 ${isNow ? "ring-2 ring-blue-500" : ""}`}
                >
                  <p className="text-sm font-semibold tabular-nums text-blue-700 dark:text-blue-400">{fmt(m.from)} – {fmt(m.to)}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <h3 className="text-[18px] font-bold tracking-[-0.01em] text-ink-1">{m.label}</h3>
                    {isNow && (
                      <span className="rounded-full bg-blue-500 px-2.5 py-1 text-xs font-bold text-on-accent">Serving now</span>
                    )}
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-ink-2">{todayMenu[m.key]}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-ink-3">
          No menu found for {activeDay}.
        </p>
      )}
    </div>
  );
}
