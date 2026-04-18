import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";

const HERO_BG = "https://images.pexels.com/photos/7562087/pexels-photo-7562087.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error("Password must be 6+ chars");
    setLoading(true);
    try {
      await register(form.email, form.password, form.name);
      toast.success("Account created");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Signup failed");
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
    <div className="min-h-screen flex bg-[#09090B] text-white" data-testid="signup-page">
      <div
        className="hidden lg:block w-1/2 relative"
        style={{ backgroundImage: `url(${HERO_BG})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#09090B]/80 via-[#09090B]/40 to-[#09090B]/80" />
        <div className="relative h-full flex flex-col justify-between p-12">
          <Link to="/" className="font-display text-2xl">Interview<span className="text-blue-500">AI</span></Link>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-blue-400 mb-3">Create your account</div>
            <h2 className="font-display text-4xl leading-tight max-w-md">Go from nervous to hired. One practice session at a time.</h2>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10"><Link to="/" className="font-display text-2xl">Interview<span className="text-blue-500">AI</span></Link></div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Start practicing</div>
          <h1 className="font-display text-3xl mt-3 mb-8">Create your account</h1>

          <Button type="button" variant="outline" className="w-full bg-zinc-950 border-zinc-800 hover:bg-zinc-900 h-11 rounded-[4px] gap-3" onClick={googleLogin} data-testid="google-signup-btn">
            Continue with Google
          </Button>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px bg-zinc-800 flex-1" />
            <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">or email</span>
            <div className="h-px bg-zinc-800 flex-1" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-widest text-zinc-400">Full name</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-2 bg-zinc-950 border-zinc-800 focus-visible:ring-blue-600 rounded-[4px] h-11" data-testid="signup-name-input" />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-widest text-zinc-400">Email</Label>
              <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-2 bg-zinc-950 border-zinc-800 focus-visible:ring-blue-600 rounded-[4px] h-11" data-testid="signup-email-input" />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-widest text-zinc-400">Password</Label>
              <Input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-2 bg-zinc-950 border-zinc-800 focus-visible:ring-blue-600 rounded-[4px] h-11" data-testid="signup-password-input" />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 h-11 rounded-[4px]" data-testid="signup-submit-btn">
              {loading ? "Creating…" : "Create account"}
            </Button>
          </form>

          <p className="text-sm text-zinc-500 mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-400 hover:text-blue-300" data-testid="go-login-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
