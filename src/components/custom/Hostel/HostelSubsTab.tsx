"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";

export default function HostelSubTabs({ HostelActiveSubTab, setHostelActiveSubTab }) {
  return (
    <SegmentedTabs
      className="mx-3 md:mx-0 mt-6 mb-6 md:w-[360px]"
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
