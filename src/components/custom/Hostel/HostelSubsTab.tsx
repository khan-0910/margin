"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";

export default function HostelSubTabs({ HostelActiveSubTab, setHostelActiveSubTab }) {
  return (
    <SegmentedTabs
      className="mx-3 mt-1 mb-4"
      value={HostelActiveSubTab}
      onChange={setHostelActiveSubTab}
      options={[
        { value: "mess", label: "Mess" },
        { value: "laundry", label: "Laundry" },
        { value: "leave", label: "Leave" }
      ]}
    />
  );
}
