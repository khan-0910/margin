"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Coffee, Sandwich, Soup, UtensilsCrossed } from "lucide-react";
import SegmentedTabs from "../../motion/SegmentedTabs";

const MEALS = [
  { key: "Breakfast", label: "Breakfast", icon: Coffee, tint: "#f59e0b", from: 7, to: 9.5 },
  { key: "Lunch", label: "Lunch", icon: Soup, tint: "#22c55e", from: 12, to: 14.5 },
  { key: "Snacks", label: "Snacks", icon: Sandwich, tint: "#ec4899", from: 16.5, to: 18 },
  { key: "Dinner", label: "Dinner", icon: UtensilsCrossed, tint: "#6366f1", from: 19, to: 21.5 },
] as const;
import { RefreshCcw } from "lucide-react";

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
      <p className="text-center text-gray-600 dark:text-gray-400 midnight:text-gray-400">
        You are not a hosteller. / Reload Data{" "}
        <button onClick={handleHostelDetailsFetch} className="mt-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors">
          <RefreshCcw className={`w-4 h-4`} />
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
    const localUrl = `/mess/${fileName}`;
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
      <h1 className="text-xl font-bold mb-2 text-center dark:text-white midnight:text-white">
        Mess Menu
      </h1>
      <h2 className="text-md font-bold mb-2 text-center text-gray-700 dark:text-gray-300 midnight:text-gray-300">
        ( Data taken from{" "}
        <a
          href="http://kaffeine.tech/unmessify"
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-blue-600 dark:text-blue-400 midnight:text-blue-400"
        >
          Unmessify
        </a>{" "}
        )
      </h2>

      <div className="flex flex-wrap gap-4 justify-center mb-6">
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="border rounded-lg p-2 shadow-sm hover:cursor-pointer bg-white dark:bg-slate-700 midnight:bg-black text-gray-900 dark:text-gray-100 midnight:text-gray-100"
        >
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="border rounded-lg p-2 shadow-sm hover:cursor-pointer bg-white dark:bg-slate-700 midnight:bg-black text-gray-900 dark:text-gray-100 midnight:text-gray-100"
        >
          <option value="Veg">Veg</option>
          <option value="Non Veg">Non Veg</option>
          <option value="Special">Special</option>
        </select>
      </div>

      <div className="flex justify-center mb-4 px-2">
        <SegmentedTabs
          size="sm"
          className="max-w-full overflow-x-auto no-scrollbar"
          value={activeDay}
          onChange={setActiveDay}
          options={shortDays.map((short) => ({ value: shortToFullDay[short], label: short }))}
        />
      </div>

      {todayMenu ? (
        <div className="px-3 pb-6">
          <h2 className="text-2xl font-bold mb-5 text-center dark:text-white midnight:text-white">
            {todayMenu.Day}
          </h2>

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
                  variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 24 } } }}
                  className={`relative p-4 rounded-2xl border bg-white dark:bg-slate-800 midnight:bg-[#0a0a0a] text-gray-800 dark:text-gray-200 midnight:text-gray-200 transition-shadow
                    ${isNow ? "border-amber-400/70 shadow-[0_0_30px_-8px_rgba(251,191,36,0.55)]" : "border-gray-200/80 dark:border-slate-700/60 midnight:border-gray-800"}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-display text-base font-semibold flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${m.tint}22`, color: m.tint }}>
                        <m.icon className="h-4 w-4" />
                      </span>
                      {m.label}
                    </h3>
                    {isNow && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" /> Now
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-gray-600 dark:text-gray-300 midnight:text-gray-300">{todayMenu[m.key]}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      ) : (
        <p className="text-center text-gray-600 dark:text-gray-300 midnight:text-gray-300">
          No menu found for {activeDay}.
        </p>
      )}
    </div>
  );
}
