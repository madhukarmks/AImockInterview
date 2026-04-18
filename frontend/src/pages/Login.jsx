import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";

const HERO_BG = "https://images.pexels.com/photos/7562087/pexels-photo-7562087.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success("Welcome back");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/auth/callback";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen flex bg-[#09090B] text-white" data-testid="login-page">
      <div
        className="hidden lg:block w-1/2 relative"
        style={{ backgroundImage: `url(${HERO_BG})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#09090B]/80 via-[#09090B]/40 to-[#09090B]/80" />
        <div className="relative h-full flex flex-col justify-between p-12">
          <Link to="/" className="font-display text-2xl" data-testid="login-brand">Interview<span className="text-blue-500">AI</span></Link>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-blue-400 mb-3">Practice Platform</div>
            <h2 className="font-display text-4xl leading-tight max-w-md">Every great hire began with a better rehearsal.</h2>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10">
            <Link to="/" className="font-display text-2xl">Interview<span className="text-blue-500">AI</span></Link>
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Welcome back</div>
          <h1 className="font-display text-3xl mt-3 mb-8">Sign in to your account</h1>

          <Button
            type="button"
            variant="outline"
            className="w-full bg-zinc-950 border-zinc-800 hover:bg-zinc-900 h-11 rounded-[4px] gap-3"
            onClick={googleLogin}
            data-testid="google-login-btn"
          >
            <GoogleIcon /> Continue with Google
          </Button>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px bg-zinc-800 flex-1" />
            <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">or email</span>
            <div className="h-px bg-zinc-800 flex-1" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-widest text-zinc-400">Email</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-2 bg-zinc-950 border-zinc-800 focus-visible:ring-blue-600 rounded-[4px] h-11"
                placeholder="you@example.com"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-widest text-zinc-400">Password</Label>
              <Input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-2 bg-zinc-950 border-zinc-800 focus-visible:ring-blue-600 rounded-[4px] h-11"
                placeholder="••••••••"
                data-testid="login-password-input"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 h-11 rounded-[4px]" data-testid="login-submit-btn">
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="text-sm text-zinc-500 mt-6">
            No account?{" "}
            <Link to="/signup" className="text-blue-400 hover:text-blue-300 underline-offset-4 hover:underline" data-testid="go-signup-link">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h5.9c-.3 1.3-1 2.4-2.2 3.2v2.6h3.6c2.1-2 3.2-4.8 3.2-7.9z"/>
      <path fill="#34A853" d="M12 23c2.9 0 5.3-1 7.1-2.6l-3.6-2.6c-1 .7-2.3 1.1-3.6 1.1-2.8 0-5.1-1.9-5.9-4.4H2.3v2.7C4.1 20.6 7.8 23 12 23z"/>
      <path fill="#FBBC05" d="M6.1 14.4c-.2-.7-.3-1.4-.3-2.1s.1-1.4.3-2.1V7.5H2.3C1.5 9 .9 10.6.9 12.3c0 1.7.6 3.3 1.4 4.8l3.8-2.7z"/>
      <path fill="#EA4335" d="M12 5.9c1.6 0 3 .6 4.2 1.6l3.2-3.2C17.3 2.6 14.9 1.6 12 1.6 7.8 1.6 4.1 4 2.3 7.5l3.8 2.7c.8-2.5 3.1-4.3 5.9-4.3z"/>
    </svg>
  );
}
