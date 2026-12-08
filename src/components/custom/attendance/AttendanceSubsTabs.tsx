"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";

export default function AttendanceSubTabs({ activeSubTab, setActiveAttendanceSubTab }) {
  return (
    <SegmentedTabs
      className="mx-3 md:mx-0 mt-6 mb-6 md:w-[360px]"
      value={activeSubTab}
      onChange={setActiveAttendanceSubTab}
      options={[
        { value: "attendance", label: "Attendance" },
        { value: "calendar", label: "Calendar" }
      ]}
    />
  );
}
