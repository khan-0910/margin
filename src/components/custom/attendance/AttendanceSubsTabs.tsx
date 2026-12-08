"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";

export default function AttendanceSubTabs({ activeSubTab, setActiveAttendanceSubTab }) {
  return (
    <SegmentedTabs
      className="mx-3 mt-1 mb-4"
      value={activeSubTab}
      onChange={setActiveAttendanceSubTab}
      options={[
        { value: "attendance", label: "Attendance" },
        { value: "calendar", label: "Calendar" }
      ]}
    />
  );
}
