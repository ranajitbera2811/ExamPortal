import { Link } from "react-router-dom";

export default function Unauthorized() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-50 text-xl font-black text-red-600">403</div>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">You do not have permission to view this page.</p>
        <Link to="/login" className="mt-6 inline-flex rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white">Back to sign in</Link>
      </div>
    </main>
  );
}
