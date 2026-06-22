import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { RegisterForm } from "@/components/auth/RegisterForm";

export function RegisterPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gray-950 px-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-sentinel-indigo/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sentinel-indigo to-violet-600 shadow-lg shadow-sentinel-indigo/20">
            <ShieldCheck className="h-5 w-5 text-white" strokeWidth={2.4} />
          </span>
          <h1 className="text-xl font-semibold tracking-tight text-white">Create your account</h1>
          <p className="text-sm text-gray-500">Start protecting your devices in minutes.</p>
        </div>

        <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-6 shadow-xl">
          <RegisterForm />
        </div>

        <p className="text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link to="/auth/login" className="font-medium text-sentinel-indigo hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
