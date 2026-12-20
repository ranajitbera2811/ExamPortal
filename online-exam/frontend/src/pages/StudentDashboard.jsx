import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchStudentExams, logoutUser } from "../hook/auth";

const formatDate = (date) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

export default function StudentDashboard({ user }) {
  const [exams, setExams] = useState([]);
  const [examError, setExamError] = useState("");
  const [loadingExams, setLoadingExams] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStudentExams()
      .then((data) => setExams(data.exams))
      .catch((e) => setExamError(e.message))
      .finally(() => setLoadingExams(false));
  }, []);

  const upcomingExams = exams.filter(
    (e) => e.status === "scheduled" && new Date(e.startsAt) >= new Date(),
  );
  const completedExams = exams.filter((e) => e.status === "completed");

  const logout = async () => {
    setLoggingOut(true);
    try {
      await logoutUser();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-700 text-white">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
              </svg>
            </div>
            <span className="font-bold text-slate-900">ExamPortal</span>
          </div>
          <button
            onClick={logout}
            disabled={loggingOut}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div>
          <p className="text-sm font-semibold text-indigo-600">
            Student portal
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">
            Welcome, {user?.fullName || "Student"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View your scheduled assessments and preparation status.
          </p>
        </div>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            [
              "Upcoming exams",
              loadingExams ? "—" : upcomingExams.length,
              "bg-indigo-50 text-indigo-700",
            ],
            [
              "Completed",
              loadingExams ? "—" : completedExams.length,
              "bg-emerald-50 text-emerald-700",
            ],
            ["Average score", "—", "bg-amber-50 text-amber-700"],
          ].map(([label, value, style]) => (
            <article
              key={label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p
                className={`mt-4 inline-flex rounded-lg px-3 py-2 text-2xl font-bold ${style}`}
              >
                {value}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Your exams</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
              {loadingExams ? "Loading..." : `${upcomingExams.length} upcoming`}
            </span>
          </div>
          {examError && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {examError}
            </p>
          )}
          {loadingExams ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Loading your exams...
            </p>
          ) : exams.length ? (
            <div className="mt-5 divide-y divide-slate-100">
              {exams.map((exam) => (
                <article
                  key={exam._id}
                  className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{exam.title}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {exam.subject} · {exam.durationMinutes} minutes ·{" "}
                      {exam.totalMarks} marks
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatDate(exam.startsAt)}
                    </p>
                  </div>
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${exam.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-indigo-50 text-indigo-700"}`}
                  >
                    {exam.status === "completed" ? "Completed" : "Scheduled"}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid min-h-48 place-items-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
              <p className="text-sm text-slate-500">
                No exams have been scheduled yet.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
