import { useEffect, useState } from "react";


export default function MoodleDisplay({ moodleData, handleFetchMoodle, setMoodleData, IDs }) {
    const [showHidden, setShowHidden] = useState(false);

    if (!moodleData || moodleData.length === 0) {
        return (
            <div className="text-xl mb-4 text-center text-gray-900 dark:text-gray-100 midnight:text-gray-100">
                <h1 className="font-bold">
                    Moodle/LMS Data
                    <button onClick={() => handleFetchMoodle()} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
                        <span className="text-sm font-semibold">Refresh</span>
                    </button>
                </h1>
                <h3 className="font-normal text-base p-2">
                    Nothing here yet? Try refreshing.
                </h3>
                <MoodleUserPassForm handleFetchMoodle={handleFetchMoodle} IDs={IDs} />
            </div>
        );
    }
    const sortedData = [...moodleData].sort(
        (a, b) => new Date(b.due) - new Date(a.due)
    );

    const visibleAssignments = sortedData.filter(
        item => showHidden || !item.hidden
    );

    const hiddenCount = sortedData.filter(item => item.hidden).length;

    const setHiddenState = (url, hidden) => {
        setMoodleData(prev => {
            const updated = prev.map(item =>
                item.url === url ? { ...item, hidden } : item
            );

            localStorage.setItem("moodleData", JSON.stringify(updated));
            return updated;
        });
    };

    const LogOutMoodle = () => {
        localStorage.setItem("IDs", JSON.stringify({ ...IDs, MoodleUsername: "", MoodlePassword: "" }))
        window.location.reload();
    }

    return (
        <div className="mt-6 p-4">
            <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
                Moodle Upcoming Exams / Assignments
                <button
                    onClick={() => handleFetchMoodle()}
                    className="ml-3 inline-flex items-center px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-on-accent font-semibold transition"
                >
                    <span className="text-sm font-semibold">Refresh</span>
                </button>
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 px-3 md:px-0">
                {visibleAssignments.map((item, idx) => {
                    const isOverdue = !item.done && new Date(item.due) < new Date();
                    const [SemCode, courseName, assignmentName] = item.name.split("/");

                    return (
                        <div
                            key={idx}
                            className="p-4 rounded-lg shadow bg-white dark:bg-slate-800 midnight:bg-black
                                       midnight:outline midnight:outline-1 midnight:outline-gray-800
                                       hover:shadow-md transition cursor-pointer"
                        >
                            <a href={item.url} target="_blank">
                                <div className="flex items-center justify-between">
                                    <h2 className="font-semibold text-gray-900 dark:text-gray-100 midnight:text-gray-200">
                                        {courseName} - {assignmentName}
                                    </h2>

                                    {item.done ? (
                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-green-500" />
                                    ) : isOverdue ? (
                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                                    ) : (
                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                                    )}
                                </div>

                                <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 midnight:text-gray-300">
                                    <strong>Teacher:</strong> {item.teachers?.[0] ?? "Unknown"}
                                </p>
                                <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 midnight:text-gray-300">
                                    <strong>Due:</strong> {item.due}
                                </p>
                            </a>

                            <div className="mt-3 flex items-center justify-between">
                                <span
                                    className={`px-3 py-1 rounded-full text-xs ${item.done
                                        ? "bg-green-200 text-green-800"
                                        : isOverdue
                                            ? "bg-red-200 text-red-800"
                                            : "bg-yellow-200 text-yellow-800"
                                        }`}
                                >
                                    {item.done ? "Completed" : isOverdue ? "Overdue" : "Pending"}
                                </span>

                                {!item.hidden ? (
                                    <button
                                        onClick={() => setHiddenState(item.url, true)}
                                        className="text-xs text-gray-500 hover:text-red-600"
                                    >
                                        Not yours? Hide it
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setHiddenState(item.url, false)}
                                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
                                    >
                                        Unhide
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            {hiddenCount > 0 && (
                <div className="mt-6 flex items-center justify-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <span>{hiddenCount} hidden assignments</span>
                    <button
                        onClick={() => setShowHidden(!showHidden)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 transition"
                    >
                        {showHidden ? "Hide hidden" : "Show hidden"}
                    </button>
                </div>
            )}
            <div className="mt-6 flex items-center justify-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                <button
                    onClick={LogOutMoodle}
                    className="w-full max-w-md px-4 py-2 rounded-lg font-medium flex items-center justify-center bg-rose text-rose-ink hover:bg-rose-mid hover:text-on-accent transition-colors"
                >
                    Log Out Moodle
                </button>
            </div>
        </div>
    );
}

export function MoodleUserPassForm({ handleFetchMoodle, IDs }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();

        if (!username || !password) return;
        await handleFetchMoodle(username, password);
        localStorage.setItem("IDs", JSON.stringify({ ...IDs, MoodleUsername: username, MoodlePassword: password }))
        window.location.reload();
    }

    return (
        <div className="flex flex-col items-center justify-center gap-6 p-6 text-center">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 midnight:text-gray-100">
                Enter Moodle Credentials
            </h2>

            <form
                onSubmit={handleSubmit}
                className="flex flex-col w-full max-w-sm gap-4"
            >
                <div className="flex flex-col text-left">
                    <label
                        className="text-sm font-medium text-gray-700 dark:text-gray-300 midnight:text-gray-200 mb-1"
                    >
                        Username (Registration No.)
                    </label>
                    <input
                        className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 
                        dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100
                        midnight:bg-surface-1 midnight:text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                        placeholder="Enter Moodle username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </div>

                <div className="flex flex-col text-left">
                    <label
                        className="text-sm font-medium text-gray-700 dark:text-gray-300 midnight:text-gray-200 mb-1"
                    >
                        Password
                    </label>
                    <input
                        type="password"
                        className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 
                        dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100
                        midnight:bg-surface-1 midnight:text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                        placeholder="Enter Moodle password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                <button
                    type="submit"
                    className="px-6 py-2 rounded-md font-medium text-on-accent font-semibold bg-blue-600 hover:bg-blue-700 
                        dark:bg-blue-500 dark:hover:bg-blue-600
                        midnight:bg-blue-500 midnight:hover:bg-blue-600
                        transition-colors duration-150"
                >
                    Continue
                </button>
            </form>
        </div>
    );
}
