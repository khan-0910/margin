"use client";

import { useEffect } from "react";

export function ReloadModal({ message, onClose, progressBar }) {
    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "auto";
        };
    }, []);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-[92%] max-w-sm rounded-[20px] border border-line bg-background p-5 text-ink-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl">Refreshing from VTOP</h2>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 transition-colors duration-150 hover:bg-surface-2 hover:text-ink-1"
                    >
                        <span className="text-sm font-semibold text-ink-2">Close</span>
                    </button>
                </div>

                {message && (
                    <div className="mt-4 space-y-3 text-sm">
                        <div className="h-1 overflow-hidden rounded-full bg-surface-2">
                            <div
                                className="h-full origin-left rounded-full bg-blue-500 transition-transform duration-300"
                                style={{ transform: `scaleX(${(progressBar ?? 0) / 100})` }}
                            />
                        </div>
                        <p className="whitespace-pre-wrap text-ink-2">{message}</p>
                    </div>
                )}
            </div>
        </div>
    );
}
