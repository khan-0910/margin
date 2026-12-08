"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import NoContentFound from "../NoContentFound";
import CGPAPredictor from "./CGPAPredictor";

export default function AllGradesDisplay({ data, handleAllGradesFetch, CGPA, attendance }) {
    if (!data || !data.grades) {
        return (
            <div>
                <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
                    Academic Grades <button onClick={handleAllGradesFetch} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
                        <span className="text-sm font-semibold">Refresh</span>
                    </button>
                </h1>
                <NoContentFound />
            </div>
        );
    }

    const semesterKeys = Object.keys(data.grades).filter((sem) => data.grades[sem]);
    if (semesterKeys.length === 0) {
        return (
            <div>
                <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
                    Academic Grades <button onClick={handleAllGradesFetch} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
                        <span className="text-sm font-semibold">Refresh</span>
                    </button>
                </h1>
                <NoContentFound />
            </div>
        );
    }

    const [activeSem, setActiveSem] = useState(semesterKeys[semesterKeys.length - 1]);
    const [openCourse, setOpenCourse] = useState(null);

    const semesterData = data.grades[activeSem];
    const gpa = semesterData?.gpa || null;
    const gradeList = semesterData?.grades || [];

    const formatNumber = (num) => {
        const numericValue = Number(num);
        if (num == null || isNaN(numericValue)) return "-";
        return Number(numericValue.toFixed(2)).toString();
    };

    return (
        <div className="py-2">
            <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
                Academic Grades <button onClick={handleAllGradesFetch} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
                    <span className="text-sm font-semibold">Refresh</span>
                </button>
            </h1>

            <div data-scrollable className="no-scrollbar mb-4 overflow-x-auto px-3 md:px-0">
                <SegmentedTabs
                    size="sm"
                    className="w-max"
                    value={activeSem}
                    onChange={(v) => { setActiveSem(v); setOpenCourse(null); }}
                    options={[
                        ...semesterKeys.map((sem) => ({
                            value: sem,
                            label: `${sem.endsWith("1") ? "Fall" : "Winter"} ${sem.slice(4, -4)}-${sem.slice(6, -2)}`,
                        })),
                        { value: "predict", label: "Predict CGPA" },
                    ]}
                />
            </div>

            {gpa && (
                <p className="mt-2 px-3 md:px-0 text-sm font-semibold text-ink-2">
                    Semester GPA <span className="ml-1 text-2xl font-extrabold tabular-nums text-ink-1">{gpa}</span>
                </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 px-3 md:px-0">
                {activeSem !== "predict" && gradeList.map((course, idx) => (
                    <div
                        key={course.courseId || course.courseCode || idx}
                        className="p-4 rounded-lg shadow bg-white dark:bg-slate-800 midnight:bg-black midnight:outline midnight:outline-1 midnight:outline-gray-800 cursor-pointer"
                        onClick={() => setOpenCourse(course.courseId)}
                    >
                        <div className="flex justify-between items-start gap-3">
                            <div className="flex-1 min-w-0">
                                <span className="font-medium text-gray-800 dark:text-gray-200 midnight:text-gray-200 text-sm sm:text-base break-words block">
                                    {course.courseCode} - {course.courseTitle}
                                </span>

                                <div className="px-3 py-1 inline-flex items-center justify-center bg-gray-200 dark:bg-slate-700 midnight:bg-gray-900 text-black dark:text-gray-300 midnight:text-gray-300 text-xs rounded-full outline outline-1 outline-gray-700 dark:outline-gray-500 midnight:outline-gray-700 mt-2">
                                    {course.courseType}
                                </div>
                            </div>

                            <div className="flex flex-col items-end flex-shrink-0 gap-2 text-sm text-right">
                                <div className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 font-medium whitespace-nowrap">
                                    Grade: {course.grade}
                                </div>
                                <div className="px-3 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 font-medium whitespace-nowrap">
                                    Total: {course.grandTotal}
                                </div>
                            </div>
                        </div>

                        {openCourse === course.courseId && (
                            <div
                                data-scrollable
                                className="fixed inset-0 flex items-center justify-center bg-black/40 z-50"
                            >
                                <div
                                    className="bg-white dark:bg-slate-800 midnight:bg-black rounded-xl shadow-lg p-6 max-w-3xl w-[95%] relative max-h-[90vh] overflow-y-auto"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100 midnight:text-gray-100">
                                        {course.courseCode} – {course.courseTitle}
                                    </h2>
                                    <p className="mb-1">
                                        <strong>Course Type:</strong> {course.courseType}
                                    </p>
                                    <p className="mb-3">
                                        <strong>Grade:</strong> {course.grade}
                                    </p>

                                    {course.range && (
                                        <div className="overflow-x-auto mt-2">
                                            <table className="w-full border border-gray-300 dark:border-gray-600 midnight:border-gray-700">
                                                <thead className="bg-gray-800 text-white dark:bg-slate-700 midnight:bg-gray-900">
                                                    <tr>
                                                        {Object.keys(course.range as Record<string, string | number>).map((grade) => (
                                                            <th key={grade} className="border p-2 text-center">
                                                                {grade}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <tr>
                                                        {Object.values(course.range as Record<string, string | number>).map((range, idx) => (
                                                            <td
                                                                key={idx}
                                                                className="border p-2 text-center text-gray-800 dark:text-gray-200 midnight:text-gray-200"
                                                            >
                                                                {range}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    )}

                                    {course.details && course.details.length > 0 ? (
                                        <div className="overflow-x-auto mt-6">
                                            <table className="w-full border border-gray-300 dark:border-gray-600 midnight:border-gray-700">
                                                <thead className="bg-gray-800 text-white dark:bg-slate-700 midnight:bg-gray-900">
                                                    <tr>
                                                        <th className="border p-2 text-left">Component Name</th>
                                                        <th className="border p-2 text-center">Max</th>
                                                        <th className="border p-2 text-center">Scored</th>
                                                        <th className="border p-2 text-center">Weightage</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {course.details.map((d, idx) => (
                                                        <tr
                                                            key={idx}
                                                            className="border-gray-300 dark:border-gray-600 midnight:border-gray-700"
                                                        >
                                                            <td className="border p-2">{d.component}</td>
                                                            <td className="border p-2 text-center">{formatNumber(d.maxMark)}</td>
                                                            <td className="border p-2 text-center">{formatNumber(d.scoredMark)}</td>
                                                            <td className="border p-2 text-center">{formatNumber(d.weightageMark)}</td>
                                                        </tr>
                                                    ))}

                                                    <tr className="font-bold border-t border-gray-400 dark:border-gray-500 midnight:border-gray-600">
                                                        <td className="border p-2">
                                                            Total
                                                        </td>
                                                        <td className="border p-2 text-center">
                                                            {formatNumber(
                                                                course.details.reduce((sum, d) => sum + (Number(d.maxMark) || 0), 0)
                                                            )}
                                                        </td>
                                                        <td className="border p-2 text-center">
                                                            {formatNumber(
                                                                course.details.reduce((sum, d) => sum + (Number(d.scoredMark) || 0), 0)
                                                            )}
                                                        </td>
                                                        <td className="border p-2 text-center">
                                                            {formatNumber(
                                                                course.details.reduce((sum, d) => sum + (Number(d.weightageMark) || 0), 0)
                                                            )}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                            No breakdown data available.
                                        </p>
                                    )}


                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setOpenCourse(null)}
                                        className="top-2 right-2 absolute cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700 midnight:hover:bg-gray-900"
                                    >
                                        <span className="text-sm font-semibold text-ink-2">Close</span>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
            {activeSem === "predict" && (
                <CGPAPredictor
                    data={data}
                    attendance={attendance}
                    CGPA={CGPA}
                />
            )}
        </div>
    );
}
