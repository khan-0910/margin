"use client";

import { Button } from "../../ui/button";

const CONTACT = "khanaydin386@gmail.com";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-2">
            <h3 className="mt-6 text-lg font-bold text-ink-1">{title}</h3>
            {children}
        </section>
    );
}

export default function PrivacyPolicyPage({ handleClose }) {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto bg-background p-6">
            <div className="mb-6 flex w-full max-w-3xl items-center justify-between">
                <h2 className="text-2xl font-bold text-ink-1">Privacy</h2>
                <Button variant="ghost" size="sm" onClick={handleClose} className="cursor-pointer">
                    <span className="text-sm font-semibold text-ink-2">Close</span>
                </Button>
            </div>

            <div className="w-full max-w-3xl space-y-3 text-sm leading-relaxed text-ink-2">
                <p>
                    This page explains what <strong className="text-ink-1">Margin</strong> does with your data. The short
                    version: your data lives in your browser, and it only travels when it has to reach VTOP.
                </p>

                <Section title="Signing in and fetching data">
                    <p>
                        Browsers cannot talk to VTOP directly, so Margin runs its own small server functions (code
                        adapted from the open-source UniCC project). When you sign in or press Refresh, your registration
                        number and password go to Margin&apos;s server over HTTPS. It signs in to VTOP for you and sends
                        your attendance, marks, timetable, calendar and hostel details straight back.
                    </p>
                    <p>
                        That server does not store or log your password or your data; it only passes them between your
                        browser and VTOP. Moodle sync and file storage, if you use them, still go through the UniCC
                        server at <strong className="text-ink-1">api-unicc.arya22.dev</strong>, which Margin does not run.
                    </p>
                </Section>

                <Section title="What stays on your device">
                    <p>
                        Everything Margin shows, plus your settings and sign-in details, is kept in your browser&apos;s
                        local storage. Margin has no database of its own. You can see and delete each stored item under
                        <strong className="text-ink-1"> Stored data</strong> in the footer, or log out to clear it all.
                    </p>
                </Section>

                <Section title="Optional features">
                    <p>
                        <strong className="text-ink-1">Notifications</strong> are off unless you turn them on in
                        Settings. If you do, your browser&apos;s push subscription is stored on the relay server so it can
                        send you alerts. Turning them off removes it.
                    </p>
                    <p>
                        <strong className="text-ink-1">File uploads</strong>, if you use them, send the chosen file to
                        the relay server so it can be stored or mailed as you asked.
                    </p>
                </Section>

                <Section title="No tracking">
                    <p>
                        Margin has no analytics, no ads and no tracking cookies. It does not build profiles, and it does
                        not sell or share your data. The site is hosted on GitHub Pages, which may keep standard server
                        logs such as IP addresses under GitHub&apos;s own privacy policy.
                    </p>
                </Section>

                <Section title="Open source">
                    <p>
                        The code is public on GitHub, so anyone can check exactly what Margin sends and where.
                    </p>
                </Section>

                <Section title="Contact">
                    <p>
                        Questions about privacy go to{" "}
                        <a href={`mailto:${CONTACT}`} className="font-semibold text-ink-1 underline underline-offset-2">
                            {CONTACT}
                        </a>
                        .
                    </p>
                </Section>

                <p className="mt-8 text-xs text-ink-3">Last updated 8 December 2026</p>
            </div>
        </div>
    );
}
