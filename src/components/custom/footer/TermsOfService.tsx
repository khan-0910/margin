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

export default function TermsOfServicePage({ handleClose }) {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto bg-background p-6">
            <div className="mb-6 flex w-full max-w-3xl items-center justify-between">
                <h2 className="text-2xl font-bold text-ink-1">Terms</h2>
                <Button variant="ghost" size="sm" onClick={handleClose} className="cursor-pointer">
                    <span className="text-sm font-semibold text-ink-2">Close</span>
                </Button>
            </div>

            <div className="w-full max-w-3xl space-y-3 text-sm leading-relaxed text-ink-2">
                <p>
                    By using <strong className="text-ink-1">Margin</strong> you agree to these terms. They are short, so
                    please read them.
                </p>

                <Section title="What Margin is">
                    <p>
                        Margin is a free, independent student project that shows your VTOP data in an easier-to-read
                        way. It is <strong className="text-ink-1">not made, approved or supported by VIT</strong> or any of
                        its departments.
                    </p>
                </Section>

                <Section title="Your account">
                    <p>
                        You sign in with your own VTOP credentials and you are responsible for using them. Margin passes
                        them through a relay server to reach VTOP, as described on the Privacy page. Only use Margin on
                        devices you trust, and log out on shared ones.
                    </p>
                </Section>

                <Section title="Numbers are estimates">
                    <p>
                        Attendance plans, skips left, grade needed and other predictions are worked out from the data
                        VTOP returns and fixed rules, such as the 75% attendance mark and fixed grade cut-offs. They can
                        be wrong: VTOP can change, holidays can move, and relative grading can shift cut-offs.{" "}
                        <strong className="text-ink-1">Always check VTOP before you decide to skip a class</strong> or
                        count on a grade.
                    </p>
                </Section>

                <Section title="No warranty">
                    <p>
                        Margin is provided as it is, with no promise that it will be accurate, available or free of bugs.
                        The developer is not liable for missed classes, attendance shortfalls, wrong grades, failed
                        sign-ins or any other loss from using it.
                    </p>
                </Section>

                <Section title="Fair use">
                    <p>
                        Do not use Margin to access accounts that are not yours, to overload VTOP or the relay server, or
                        for anything that breaks VIT&apos;s rules.
                    </p>
                </Section>

                <Section title="Free and open source">
                    <p>
                        Margin has no ads, no fees and no paid features. The code is open source under the MIT licence.
                    </p>
                </Section>

                <Section title="Changes">
                    <p>
                        These terms may change as Margin changes. The date below shows the latest version, and using
                        Margin after a change means you accept it.
                    </p>
                </Section>

                <Section title="Contact">
                    <p>
                        Questions or feedback:{" "}
                        <a href={`mailto:${CONTACT}`} className="font-semibold text-ink-1 underline underline-offset-2">
                            {CONTACT}
                        </a>
                    </p>
                </Section>

                <p className="mt-8 text-xs text-ink-3">Last updated 8 December 2026</p>
            </div>
        </div>
    );
}
