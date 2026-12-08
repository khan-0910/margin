"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";

export default function ExamsSubTabs({ activeSubTab, setActiveSubTab }) {
  return (
    <SegmentedTabs
      className="mx-3 mt-1 mb-4"
      value={activeSubTab}
      onChange={setActiveSubTab}
      options={[
        { value: "marks", label: "Marks" },
        { value: "schedule", label: "Schedule" },
        { value: "grades", label: "Grades" }
      ]}
    />
  );
}
