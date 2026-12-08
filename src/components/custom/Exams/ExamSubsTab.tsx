"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";

export default function ExamsSubTabs({ activeSubTab, setActiveSubTab }) {
  return (
    <SegmentedTabs
      className="mx-3 md:mx-0 mt-6 mb-6 md:w-[360px]"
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
