import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchAdminDashboard, logoutUser } from "../hook/auth";

const BookIcon = () => (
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
);

export default function AdminDashboard({ user }) {
  const [dashboard, setDashboard] = useState(null);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchAdminDashboard()
      .then(setDashboard)
      .catch((e) => setLoadError(e.message));
  }, []);

  const logout = async () => {
    await logoutUser().catch(() => {});
    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-700 text-white">
            <BookIcon />
          </div>
          <span className="font-bold text-slate-900">ExamPortal</span>
        </div>
        <nav className="mt-10 space-y-2">
          <button className="flex w-full items-center gap-3 rounded-xl bg-indigo-50 px-3 py-3 text-sm font-bold text-indigo-700">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            Overview
          </button>
        </nav>
        <button
          onClick={logout}
          className="mt-auto rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Sign out
        </button>
      </aside>

      <div className="lg:pl-64">
        <header className="flex h-18 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8 lg:justify-end">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-700 text-white">
              <BookIcon />
            </div>
            <button
              onClick={logout}
              className="text-sm font-bold text-slate-600"
            >
              Sign out
            </button>
          </div>
          <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700">
            {user?.fullName || "Administrator"}
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <p className="text-sm font-semibold text-indigo-600">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">
            System overview
          </h1>
          {loadError && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {loadError}
            </p>
          )}
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Students", dashboard?.stats.students],
              ["Upcoming exams", dashboard?.stats.scheduledExams],
              ["Completed exams", dashboard?.stats.completedExams],
              ["Proctors", dashboard?.stats.proctors],
            ].map(([label, value]) => (
              <article
                key={label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {value ?? "—"}
                </p>
              </article>
            ))}
          </section>
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-slate-900">Exam catalogue</h2>
            {dashboard?.exams?.length ? (
              <div className="mt-4 divide-y divide-slate-100">
                {dashboard.exams.map((exam) => (
                  <article
                    key={exam._id}
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {exam.title}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {exam.subject} · {exam.durationMinutes} minutes ·{" "}
                        {exam.totalMarks} marks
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
              <p className="mt-5 text-sm text-slate-500">
                {dashboard ? "No exams found." : "Loading dashboard data..."}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
