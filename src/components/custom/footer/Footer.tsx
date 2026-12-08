"use client";

import { useState } from "react";
import { IconToggle } from "../toggle";
import { Button } from "../../ui/button";
import DataPage from "./DataPage";
import PrivacyPolicyPage from "./PrivacyPolicy";
import TermsOfServicePage from "./TermsOfService";

type FooterProps = {
  isLoggedIn: boolean;
}

export default function Footer({ isLoggedIn }: FooterProps) {
  const [showStoragePage, setShowStoragePage] = useState<boolean>(false);
  const [storageData, setStorageData] = useState<Record<string, string | null>>({});
  const [showPolicy, setShowPolicy] = useState<boolean>(false);
  const [showTOS, setShowTOS] = useState<boolean>(false);

  const openStoragePage = () => {
    const data: Record<string, string> = {};

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const value = localStorage.getItem(key);
      if (value !== null) data[key] = value;
    }

    const sortedEntries = Object.entries(data).sort(
      (a, b) => (a[1]?.length || 0) - (b[1]?.length || 0)
    );

    const sortedData = Object.fromEntries(sortedEntries);
    const ordered: Record<string, string> = {};

    if (sortedData.username) ordered.username = sortedData.username;
    if (sortedData.password) ordered.password = sortedData.password;
    for (const key in sortedData) {
      if (key !== "username" && key !== "password") {
        ordered[key] = sortedData[key];
      }
    }

    setStorageData(ordered);
    setShowStoragePage(true);
  };

  const handleDeleteItem = (key: string) => {
    localStorage.removeItem(key);
    setStorageData((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
  };

  return (
    <footer className="text-ink-2">
      {showStoragePage && isLoggedIn && <DataPage handleClose={() => setShowStoragePage(false)} handleDeleteItem={handleDeleteItem} storageData={storageData} />}
      {showPolicy && <PrivacyPolicyPage handleClose={() => setShowPolicy(false)} />}
      {showTOS && <TermsOfServicePage handleClose={() => setShowTOS(false)} />}
      <div className="max-w-6xl mx-auto mt-12 px-3 md:px-6 py-6 border-t border-line flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-ink-3 leading-5">
          <p>
            Margin, built on{" "}
            <a href="https://github.com/Arya4930/UniCC" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink-1">
              UniCC by Arya4930
            </a>{" "}
            (MIT)
          </p>
          <p>
            <button onClick={() => setShowPolicy(true)} className="underline underline-offset-2 hover:text-ink-1">Privacy</button>
            <span className="mx-2">·</span>
            <button onClick={() => setShowTOS(true)} className="underline underline-offset-2 hover:text-ink-1">Terms</button>
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={openStoragePage} className="h-9 rounded-xl px-3 text-xs font-semibold text-ink-2 transition-colors hover:text-ink-1">
            Stored data
          </button>
          <IconToggle />
        </div>
      </div>
    </footer>
  );
}
