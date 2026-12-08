"use client"
import { asset } from "@/lib/basePath";

import { useEffect, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"


const LaundryLinks = {
  Male: {
    A: "https://kanishka-developer.github.io/unmessify/json/en/VITC-A-L.json",
    C: "https://kanishka-developer.github.io/unmessify/json/en/VITC-CB-L.json",
    D1: "https://kanishka-developer.github.io/unmessify/json/en/VITC-D1-L.json",
    D2: "https://kanishka-developer.github.io/unmessify/json/en/VITC-D2-L.json",
    E: "https://kanishka-developer.github.io/unmessify/json/en/VITC-E-L.json",
  },
  Female: {
    B: "https://kanishka-developer.github.io/unmessify/json/en/VITC-B-L.json",
    C: "https://kanishka-developer.github.io/unmessify/json/en/VITC-CG-L.json",
  },
}

export default function LaundrySchedule({ hostelData, handleHostelDetailsFetch }) {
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
  const [gender, setGender] = useState("")
  const [hostel, setHostel] = useState("")
  const [schedule, setSchedule] = useState([])

  const hostelOptions = {
    Male: ["A", "C", "D1", "D2", "E"],
    Female: ["B", "C"],
  }

  const today = new Date().getDate()

  useEffect(() => {
    if (!hostelData.hostelInfo) return

    const normalizedGender =
      hostelData.hostelInfo.gender?.toLowerCase() === "female"
        ? "Female"
        : "Male";
    const blockName = hostelData.hostelInfo.blockName?.split(" ")[0] || "A";

    setGender(normalizedGender);
    setHostel(blockName);
  }, [hostelData.hostelInfo]);

  async function fetchLaundryWithCache(gender, hostel, setSchedule) {
    if (!LaundryLinks[gender] || !LaundryLinks[gender][hostel]) return;

    const fileName = `VITC-${hostel}-${gender[0]}-L.json`;
    const localUrl = asset(`/laundry/${fileName}`);
    const remoteUrl = LaundryLinks[gender][hostel];

    try {
      const cached = localStorage.getItem(fileName);
      if (cached) {
        const parsed = JSON.parse(cached);
        setSchedule(parsed.list || []);
      }
    } catch (err) {
      console.warn("LocalStorage read failed:", err);
    }

    if (!localStorage.getItem(fileName)) {
      try {
        const res = await fetch(localUrl);
        const data = await res.json();
        setSchedule(data.list || []);
        localStorage.setItem(fileName, JSON.stringify(data));
      } catch (err) {
        console.error("Error loading laundry from public folder:", err);
      }
    }

    fetch(remoteUrl, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setSchedule(data.list || []);
        localStorage.setItem(fileName, JSON.stringify(data));
      })
      .catch((err) => {
        console.warn("Remote fetch failed, keeping cached:", err);
      });
  }

  useEffect(() => {
    if (!gender || !hostel) return;
    fetchLaundryWithCache(gender, hostel, setSchedule);
  }, [gender, hostel]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 px-3 md:px-0">
        <div>
          <h2 className="text-2xl text-ink-1">Laundry dates</h2>
          <p className="mt-1 text-xs text-ink-3">
            From{" "}
            <a href="http://kaffeine.tech/unmessify" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink-1">
              Unmessify
            </a>
          </p>
        </div>
      {gender && (
        <div className="flex gap-2">
          <select
            value={gender}
            onChange={(e) => { setGender(e.target.value); setHostel(hostelOptions[e.target.value][0]) }}
            className="h-9 rounded-[10px] bg-surface-1 px-3 text-sm font-semibold text-ink-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <option value="Male">Men's blocks</option>
            <option value="Female">Women's blocks</option>
          </select>

          <select
            value={hostel}
            onChange={(e) => setHostel(e.target.value)}
            className="h-9 rounded-[10px] bg-surface-1 px-3 text-sm font-semibold text-ink-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {hostelOptions[gender]?.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      )}
      </div>

      {schedule.length > 0 ? (
        <div data-scrollable className="card-soft mx-3 md:mx-0 overflow-x-auto">
          <table className="min-w-full border-collapse table-auto text-ink-1">
            <thead className="text-ink-2">
              <tr>
                <th className="px-4 py-2 text-center border-b border-gray-300 dark:border-gray-700">
                  Date
                </th>
                <th className="px-4 py-2 text-center border-b border-gray-300 dark:border-gray-700">
                  Room Number Range
                </th>
              </tr>
            </thead>
            <tbody>
              {schedule.map((item) => {
                const isToday = parseInt(item.Date, 10) === today;
                return (
                  <tr
                    key={item.Id}
                    className={`${isToday
                      ? "bg-yellow-200 dark:bg-yellow-600 midnight:bg-yellow-600 font-bold"
                      : ""
                      }`}
                  >
                    <td className="px-4 py-2 text-center border-b border-gray-800 dark:border-gray-700">
                      {item.Date}
                    </td>
                    <td className="px-4 py-2 text-center border-b border-gray-800 dark:border-gray-700">
                      {item.RoomNumber}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-ink-3">
          No laundry dates for this block yet
        </p>
      )}
    </div>
  );
}
