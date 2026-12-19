import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-6">
      <div className="text-center">
        <p className="text-7xl font-black text-indigo-100">404</p>
        <h1 className="-mt-3 text-2xl font-bold text-slate-900">Page not found</h1>
        <Link to="/login" className="mt-6 inline-flex rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white">Return to sign in</Link>
      </div>
    </main>
  );
}
