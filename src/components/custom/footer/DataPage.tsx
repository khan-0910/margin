"use client";


import { useState, useEffect, use } from "react";
import { Button } from "../../ui/button";

interface LocalStorageItemProps {
    storageKey: string;
    value: string;
    onDelete: () => void;
}

interface DataPageProps {
    handleClose: () => void;
    handleDeleteItem: (key: string) => void;
    storageData: Record<string, string>;
}

function LocalStorageItem({ storageKey, value, onDelete }: LocalStorageItemProps) {
    const [showValue, setShowValue] = useState<boolean>(
        storageKey.includes("password") || storageKey.includes("username") || storageKey.includes("IDs") ? false : true
    );
    const [expanded, setExpanded] = useState<boolean>(false);
    const [copied, setCopied] = useState<boolean>(false);

    let parsedValue: string = value;
    try {
        parsedValue = JSON.stringify(JSON.parse(value), null, 2);
    } catch (e) { }

    const isLarge = parsedValue.length > 100;
    const displayValue = isLarge && !expanded
        ? parsedValue.slice(0, 100) + "..."
        : parsedValue;

    return (
        <div className="flex flex-col bg-white dark:bg-slate-800 midnight:bg-black p-3 rounded-lg shadow border border-gray-300 dark:border-gray-700 midnight:border-gray-800">
            <div className="flex justify-between items-start">
                <div className="flex-1">
                    <p className="font-medium text-gray-800 dark:text-gray-200 midnight:text-gray-100 break-all">
                        {storageKey}
                    </p>
                    <pre
                        className={`text-sm text-gray-600 dark:text-gray-400 midnight:text-gray-300 break-all mt-1 whitespace-pre-wrap font-mono transition-colors duration-300 ease-in-out ${!showValue ? "blur-sm select-none" : ""
                            }`}
                        onClick={() => setShowValue(true)}
                    >
                        {displayValue}
                    </pre>
                    {isLarge && (
                        <button
                            className="mt-2 hover:cursor-pointer flex items-center gap-1 text-blue-600 dark:text-blue-400 text-xs font-medium hover:underline"
                            onClick={() => setExpanded(!expanded)}
                        >
                            {expanded ? (
                                <>
                                    Show less
                                </>
                            ) : (
                                <>
                                    Show more
                                </>
                            )}
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-2 ml-3">
                    <button
                        onClick={() => {navigator.clipboard.writeText(parsedValue); setCopied(true); setTimeout(() => setCopied(false), 2000);}}
                        className="hover:cursor-pointer text-blue-500 hover:text-blue-700 dark:hover:text-blue-400 midnight:hover:text-blue-400 transition cursor-pointer"
                    >
                        <span className="text-xs font-semibold">{copied ? "Copied" : "Copy"}</span>
                    </button>
                    <button
                        onClick={onDelete}
                        className="hover:cursor-pointer text-red-500 hover:text-red-700 dark:hover:text-red-400 midnight:hover:text-red-400 transition cursor-pointer"
                    >
                        <span className="text-sm font-semibold text-ink-2">Close</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function DataPage({ handleClose, handleDeleteItem, storageData }: DataPageProps) {
    return (
        <div className="fixed inset-0 z-50 bg-gray-100 dark:bg-slate-900 midnight:bg-black bg-opacity-95 flex flex-col items-center justify-start overflow-y-auto p-6">
            <div className="w-full flex justify-between items-center mb-6 max-w-3xl">
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 midnight:text-gray-100">
                    Locally Stored Data
                </h2>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClose}
                    className="cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-800 midnight:hover:bg-gray-900"
                >
                    <span className="text-sm font-semibold text-ink-2">Close</span>
                </Button>
            </div>
            <div className="w-full max-w-3xl space-y-3">
                {Object.keys(storageData).length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 midnight:text-gray-400 text-center">
                        No data found
                    </p>
                ) : (
                    (Object.entries(storageData) as [string, string][]).map(([key, value]) => (
                        <LocalStorageItem
                            key={key}
                            storageKey={key}
                            value={value}
                            onDelete={() => handleDeleteItem(key)}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
