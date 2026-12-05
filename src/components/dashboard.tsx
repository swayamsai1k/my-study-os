"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase";
import { loadStudyData, saveStudyData } from "@/lib/studyData";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, Bookmark, Pin, Star, FileText, FileSpreadsheet, Upload, Download, FileDown, Plus, Folder, Maximize2, Minimize2, Eye, Edit3, Link2, Clock,
  UserCircle, BellRing, ShieldCheck, Sun, Moon, Monitor, Database,
  CalendarDays, Check, ChevronDown, Clock3, Flame, GraduationCap, Coffee, History, Pause, RotateCcw, Save,
  LayoutDashboard, Menu, MoreHorizontal, Play, Search, Settings,
  Target, Timer, TrendingUp, X, Zap, Pencil, Trash2, BookOpenCheck, RotateCw
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis, BarChart, Bar
} from "recharts";

type Task = { id: number; title: string; subject: string; time: string; duration: string; done: boolean; priority: "High" | "Medium" | "Low"; date?: string };
type TopicStatus = "Not started" | "In progress" | "Completed";
type StudyTopic = { id: number; title: string; status: TopicStatus; confidence: number; revisions: number };
type StudySubject = { id: number; name: string; color: string; description: string; topics: StudyTopic[] };

const starterSubjects: StudySubject[] = [
  { id: 101, name: "Python", color: "#5578f6", description: "Programming fundamentals", topics: [
    { id: 1001, title: "Variables and data types", status: "Completed", confidence: 4, revisions: 2 },
    { id: 1002, title: "Conditions and loops", status: "In progress", confidence: 3, revisions: 1 },
    { id: 1003, title: "Functions", status: "Not started", confidence: 2, revisions: 0 }
  ]},
  { id: 102, name: "DSA", color: "#20b89a", description: "Data structures and algorithms", topics: [
    { id: 1004, title: "Binary search", status: "In progress", confidence: 3, revisions: 1 },
    { id: 1005, title: "Sorting algorithms", status: "Not started", confidence: 2, revisions: 0 }
  ]},
  { id: 103, name: "DevOps", color: "#a78bfa", description: "Development and operations", topics: [
    { id: 1006, title: "Docker fundamentals", status: "Not started", confidence: 2, revisions: 0 }
  ]}
];

const initialTasks: Task[] = [
  { id: 1, title: "Revise Python functions", subject: "Python", time: "09:00 – 10:00", duration: "1h", done: false, priority: "High" },
  { id: 2, title: "Binary search problems", subject: "DSA", time: "11:00 – 12:30", duration: "1.5h", done: true, priority: "Medium" },
  { id: 3, title: "Docker fundamentals", subject: "DevOps", time: "16:00 – 17:00", duration: "1h", done: false, priority: "Medium" }
];

const weekly = [
  { day: "Mon", hours: 2.5 }, { day: "Tue", hours: 3.2 }, { day: "Wed", hours: 1.8 },
  { day: "Thu", hours: 4.1 }, { day: "Fri", hours: 3.4 }, { day: "Sat", hours: 2.7 }, { day: "Sun", hours: 0.8 }
];
const dashboardSubjectSamples = [
  { name: "Programming", detail: "Python · DSA · OOP", percent: 72, color: "#5578f6", hours: "18.5h" },
  { name: "DevOps", detail: "Docker · Git · CI/CD", percent: 48, color: "#20b89a", hours: "12h" },
  { name: "AI / ML", detail: "ML · Deep Learning", percent: 35, color: "#a78bfa", hours: "8.5h" },
  { name: "Cloud", detail: "AWS · Azure", percent: 22, color: "#f4a94f", hours: "5h" }
];

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// Use the browser's local calendar date (not UTC) for date inputs.
function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTaskMinutes(timeRange: string): [number, number] | null {
  const match = timeRange.match(/(\d{2}):(\d{2})\s*[–-]\s*(\d{2}):(\d{2})/);
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  return end > start ? [start, end] : null;
}

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [plannerDataLoaded, setPlannerDataLoaded] = useState(false);
  const [target, setTarget] = useState(4);
  const [showTarget, setShowTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState("4");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [displayName, setDisplayName] = useState("Swayam Sai");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountUserId, setAccountUserId] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [todayHours, setTodayHours] = useState(2.5);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [studySubjects, setStudySubjects] = useState<StudySubject[]>(starterSubjects);
  const [subjectsDataLoaded, setSubjectsDataLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadAccountProfile() {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error("Could not load signed-in user:", userError);
        return;
      }
      if (!mounted || !user) return;

      setAccountUserId(user.id);
      setAccountEmail(user.email ?? "");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Could not load Supabase profile:", profileError);
      }

      const profileName =
        profile?.display_name ||
        user.user_metadata?.display_name ||
        user.user_metadata?.full_name;

      if (mounted && typeof profileName === "string" && profileName.trim()) {
        const name = profileName.trim();
        setDisplayName(name);

        // Keep the existing local settings in step with the signed-in profile.
        try {
          const raw = localStorage.getItem("study-os-settings-v1");
          const current = raw ? JSON.parse(raw) : {};
          localStorage.setItem(
            "study-os-settings-v1",
            JSON.stringify({ ...current, displayName: name })
          );
        } catch {
          // The Supabase profile remains the source of truth.
        }
      }
    }

    void loadAccountProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      void loadAccountProfile();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleDisplayNameChange(value: string) {
    setDisplayName(value);
    if (!accountUserId) return;

    const { error } = await supabase
      .from("profiles")
      .update({ display_name: value })
      .eq("id", accountUserId);

    if (error) {
      console.error("Could not save profile name to Supabase:", error);
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Could not sign out:", error);
      window.alert("Could not sign out. Please try again.");
      return;
    }
    window.location.href = "/login";
  }

  useEffect(() => {
    try {
      const profileSettings = localStorage.getItem("study-os-settings-v1");
      if (profileSettings) {
        const parsedProfile = JSON.parse(profileSettings);
        if (typeof parsedProfile.displayName === "string" && parsedProfile.displayName.trim()) setDisplayName(parsedProfile.displayName.trim());
      }
      const saved = localStorage.getItem("study-os-phase1");
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data.tasks)) setTasks(data.tasks);
        if (typeof data.target === "number") setTarget(data.target);
        if (typeof data.todayHours === "number") setTodayHours(data.todayHours);
        if (typeof data.timerSeconds === "number") setTimerSeconds(data.timerSeconds);
        if (typeof data.timerStart === "number") {
          setTimerStart(data.timerStart);
          setTimerRunning(true);
        }
      }
    } catch { /* Ignore invalid local browser data and use starter values. */ }
  }, []);

  // Load this account's planner from Supabase. If it has no planner yet,
  // migrate the existing browser tasks once without deleting the local backup.
  useEffect(() => {
    let cancelled = false;

    async function loadPlanner() {
      try {
        const cloudTasks = await loadStudyData<Task[]>("planner");
        if (cancelled) return;

        if (Array.isArray(cloudTasks)) {
          setTasks(cloudTasks);
        } else {
          let legacyTasks = initialTasks;

          try {
            const raw = localStorage.getItem("study-os-phase1");
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed.tasks)) legacyTasks = parsed.tasks;
            }
          } catch {
            // Keep the starter tasks if the old browser data is invalid.
          }

          setTasks(legacyTasks);
          await saveStudyData("planner", legacyTasks);
        }

        if (!cancelled) setPlannerDataLoaded(true);
      } catch (error) {
        console.error("Could not load planner data from Supabase:", error);
        // Keep cloud saving disabled if loading failed, to avoid overwriting
        // existing cloud data with starter or stale browser data.
      }
    }

    void loadPlanner();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save planner changes only after the signed-in user's cloud data has loaded.
  useEffect(() => {
    if (!plannerDataLoaded) return;

    void saveStudyData("planner", tasks).catch(error => {
      console.error("Could not save planner data to Supabase:", error);
    });
  }, [tasks, plannerDataLoaded]);

  useEffect(() => {
    localStorage.setItem("study-os-phase1", JSON.stringify({ tasks, target, todayHours, timerStart, timerSeconds }));
  }, [tasks, target, todayHours, timerStart, timerSeconds]);

  // Multiple custom reminders are checked while this app tab is open (including in the background).
  // Each enabled reminder fires once per local calendar day; disabled reminders are skipped.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkReminders = () => {
      try {
        const raw = localStorage.getItem("study-os-settings-v1");
        if (!raw || !("Notification" in window) || Notification.permission !== "granted") return;
        const prefs = JSON.parse(raw) as { reminders?: Array<{id:string; enabled:boolean; time:string; note:string}>; remindersEnabled?: boolean; reminderTime?: string };
        let reminders = Array.isArray(prefs.reminders) ? prefs.reminders : [];
        // Migrate the previous single daily reminder without losing its setting.
        if (!Array.isArray(prefs.reminders) && prefs.remindersEnabled && prefs.reminderTime) {
          reminders = [{ id: "legacy-daily", enabled: true, time: prefs.reminderTime, note: "Your daily study reminder is here." }];
        }
        const now = new Date();
        const today = getLocalDateString(now);
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const firedKey = "study-os-reminders-fired-v2";
        const firedRaw = localStorage.getItem(firedKey);
        const fired = firedRaw ? JSON.parse(firedRaw) as Record<string,string> : {};
        let changed = false;
        reminders.forEach(reminder => {
          if (!reminder.enabled || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time || "")) return;
          const [hours, minutes] = reminder.time.split(":").map(Number);
          if (currentMinutes < hours * 60 + minutes || fired[reminder.id] === today) return;
          const body = (reminder.note || "Time for your study session 📚").trim();
          const notification = new Notification("My Study OS reminder", { body, tag: `my-study-os-${reminder.id}-${today}`, icon: "/favicon.ico" });
          notification.onclick = () => { window.focus(); notification.close(); };
          fired[reminder.id] = today;
          changed = true;
        });
        if (changed) localStorage.setItem(firedKey, JSON.stringify(fired));
      } catch (error) {
        console.error("Could not check study reminders:", error);
      }
    };
    checkReminders();
    const intervalId = window.setInterval(checkReminders, 15000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Load this account's subjects and topics from Supabase.
  // If this account has no cloud record yet, migrate the existing browser copy.
  useEffect(() => {
    let cancelled = false;

    async function loadSubjects() {
      try {
        const cloudSubjects = await loadStudyData<StudySubject[]>("subjects");
        if (cancelled) return;

        if (Array.isArray(cloudSubjects)) {
          setStudySubjects(cloudSubjects);
        } else {
          let legacySubjects = starterSubjects;

          try {
            const saved = localStorage.getItem("study-os-subjects-v1");
            if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed)) legacySubjects = parsed;
            }
          } catch {
            // Keep starter subjects if the old browser data is invalid.
          }

          setStudySubjects(legacySubjects);
          await saveStudyData("subjects", legacySubjects);
        }

        if (!cancelled) setSubjectsDataLoaded(true);
      } catch (error) {
        console.error("Could not load subjects from Supabase:", error);
        // Do not enable cloud saving after a failed load, to avoid overwriting cloud data.
      }
    }

    void loadSubjects();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the browser copy as a backup.
  useEffect(() => {
    localStorage.setItem("study-os-subjects-v1", JSON.stringify(studySubjects));
  }, [studySubjects]);

  // Save subject and topic changes to the signed-in user's Supabase record.
  useEffect(() => {
    if (!subjectsDataLoaded) return;

    void saveStudyData("subjects", studySubjects).catch(error => {
      console.error("Could not save subjects to Supabase:", error);
    });
  }, [studySubjects, subjectsDataLoaded]);

  useEffect(() => {
    if (!timerRunning || timerStart === null) return;
    const tick = () => setTimerSeconds(Math.max(0, Math.floor((Date.now() - timerStart) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerStart]);

  const completed = tasks.filter(t => t.done).length;
  const progress = Math.min(100, Math.round((todayHours / target) * 100));
  const searchResults = tasks.filter(task =>
    `${task.title} ${task.subject} ${task.priority}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
  ).slice(0, 6);
  const dateLabel = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const timerLabel = useMemo(() => {
    const h = Math.floor(timerSeconds / 3600).toString().padStart(2, "0");
    const m = Math.floor((timerSeconds % 3600) / 60).toString().padStart(2, "0");
    const s = (timerSeconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  }, [timerSeconds]);

  function toggleTask(id: number) {
    setTasks(current => current.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }
  function startTimer() {
    if (!timerRunning) {
      setTimerStart(Date.now() - timerSeconds * 1000);
      setTimerRunning(true);
    }
  }
  function pauseTimer() {
    if (timerStart !== null) setTimerSeconds(Math.max(0, Math.floor((Date.now() - timerStart) / 1000)));
    setTimerRunning(false);
    setTimerStart(null);
  }
  function stopTimer() {
    const elapsedSeconds = timerRunning && timerStart !== null
      ? Math.max(0, Math.floor((Date.now() - timerStart) / 1000))
      : timerSeconds;
    if (elapsedSeconds > 0) {
      setTodayHours(h => Number((h + elapsedSeconds / 3600).toFixed(2)));
    }
    setTimerRunning(false); setTimerStart(null); setTimerSeconds(0);
  }

  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Study Planner", icon: CalendarDays },
    { label: "Study Timer", icon: Timer },
    { label: "Subjects & Topics", icon: BookOpen },
    { label: "Learning Progress", icon: TrendingUp },
    { label: "My Notes", icon: GraduationCap },
    { label: "Excel Management", icon: Activity },
    { label: "Analytics & Reports", icon: Target }
  ];

  const Sidebar = () => (
    <aside className="desktop-sidebar fixed left-0 top-0 z-30 flex h-screen w-[250px] flex-col bg-[#101b33] px-5 py-6 text-white">
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5578f6]"><GraduationCap size={22}/></div>
        <div><div className="text-[16px] font-bold tracking-tight">My Study OS</div><div className="mt-0.5 text-[10px] tracking-[.16em] text-[#8290ad]">YOUR LEARNING SPACE</div></div>
      </div>
      <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#74819c]">Workspace</div>
      <nav className="flex flex-col gap-1">
        {navItems.map(item => {
          const Icon = item.icon;
          return <button key={item.label} onClick={() => setActiveNav(item.label)} className={`sidebar-link ${activeNav === item.label ? "active" : ""}`}><Icon size={17}/><span>{item.label}</span>{item.label === "Study Planner" && <span className="ml-auto rounded-md bg-[#33466d] px-2 py-0.5 text-[10px]">{tasks.filter(task => !task.done).length}</span>}</button>;
        })}
      </nav>
      <div className="mb-3 mt-8 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#74819c]">Preferences</div>
      <button onClick={() => setActiveNav("Notifications")} className={`sidebar-link ${activeNav === "Notifications" ? "active" : ""}`}><Bell size={17}/>Notifications</button>
      <button onClick={() => setActiveNav("Settings")} className={`sidebar-link ${activeNav === "Settings" ? "active" : ""}`}><Settings size={17}/>Settings</button>
      <div className="mt-auto rounded-2xl border border-[#2c3b59] bg-[#192844] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold"><Zap size={15} className="text-amber-300"/>Stay consistent</div>
        <p className="text-[11px] leading-5 text-[#a9b5cb]">Small focused sessions add up. Show up for your goals today.</p>
        <div className="mt-3 h-1.5 rounded-full bg-[#34415b]"><div className="h-full w-[68%] rounded-full bg-[#6685ff]"/></div>
      </div>
      <div className="relative mt-5 flex items-center gap-3 border-t border-[#2c3b59] pt-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dce5ff] text-xs font-bold text-[#314caa]">{displayName.split(/\\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()).join("") || "U"}</div>
        <div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold">{displayName}</div><div className="truncate text-[10px] text-[#8290ad]">{accountEmail || "Personal account"}</div></div>
        <button onClick={() => setProfileOpen(open => !open)} title="Account options" aria-label="Account options" aria-expanded={profileOpen} className="rounded-lg p-1.5 text-[#8290ad] hover:bg-[#263653] hover:text-white"><MoreHorizontal size={18}/></button>
        {profileOpen && <div className="absolute bottom-12 right-0 z-50 w-36 rounded-xl border border-[#2c3b59] bg-[#192844] p-1.5 shadow-xl">
          <button onClick={handleSignOut} className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-300 hover:bg-[#263653]">Sign out</button>
        </div>}
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <Sidebar/>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[270px] bg-[#101b33] p-5" onClick={e => e.stopPropagation()}><div className="mb-5 flex items-center justify-between text-white"><b>My Study OS</b><button onClick={() => setMobileOpen(false)}><X/></button></div>{navItems.map(item => <button key={item.label} onClick={() => {setActiveNav(item.label);setMobileOpen(false);}} className="sidebar-link"><item.icon size={17}/>{item.label}</button>)}</div></div>}
      <main className="main-content ml-[250px] min-h-screen">
        <header className="topbar sticky top-0 z-20 flex items-center justify-between border-b border-[#edf0f5] bg-white/90 px-8 py-[18px] backdrop-blur">
          <div className="flex items-center gap-3">
            <button className="hidden rounded-lg p-2 hover:bg-slate-100 max-lg:block" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19}/></button>
            <div><div className="text-[13px] text-[#8993a5]">Workspace / <span className="font-medium text-[#34415a]">{activeNav}</span></div><div className="mt-1 text-[17px] font-bold text-[#172033]">{activeNav}</div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hide-mobile relative flex items-center gap-2 rounded-xl border border-[#edf0f5] bg-[#fafbfe] px-3 py-2 text-xs text-[#929bad]">
              <Search size={15}/>
              <input value={searchQuery} onFocus={() => setSearchOpen(true)} onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true); }} onKeyDown={e => { if (e.key === "Escape") setSearchOpen(false); if (e.key === "Enter" && searchResults.length) { setActiveNav("Study Planner"); setSearchOpen(false); } }} placeholder="Search tasks and subjects..." className="w-[190px] bg-transparent text-xs text-[#34415a] outline-none placeholder:text-[#929bad]" />
              {searchQuery && <button onClick={() => {setSearchQuery("");setSearchOpen(false);}} aria-label="Clear search"><X size={13}/></button>}
              {searchOpen && searchQuery.trim() && <div className="absolute right-0 top-11 z-50 w-[290px] rounded-xl border border-[#e8edf4] bg-white p-2 shadow-xl">
                <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#929bad]">Matching study tasks</div>
                {searchResults.length ? searchResults.map(task => <button key={task.id} onClick={() => {setActiveNav("Study Planner");setSearchOpen(false);}} className="block w-full rounded-lg px-2 py-2 text-left hover:bg-[#f5f7fb]"><div className="text-xs font-semibold text-[#34415a]">{task.title}</div><div className="mt-1 text-[10px] text-[#929bad]">{task.subject} · {task.priority}</div></button>) : <div className="px-2 py-3 text-xs text-[#929bad]">No matching tasks found.</div>}
                <div className="border-t border-[#f0f2f6] px-2 pt-2 text-[10px] text-[#9aa3b2]">Search currently covers your saved planner tasks.</div>
              </div>}
            </div>
            <div className="relative">
              <button
                onClick={() => { setNotificationsOpen(open => !open); setProfileOpen(false); setSearchOpen(false); }}
                className="relative rounded-xl border border-[#edf0f5] p-2.5 text-[#66728a] hover:bg-slate-50"
                aria-label="Open notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={17}/>
                {tasks.some(task => !task.done) && <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[9px] font-bold text-white">{tasks.filter(task => !task.done).length}</span>}
              </button>
              {notificationsOpen && <div className="absolute right-0 top-12 z-[60] w-[320px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#e8edf4] bg-white p-4 shadow-xl">
                <div className="flex items-center justify-between"><div><h3 className="text-sm font-bold text-[#202b40]">Notifications</h3><p className="mt-1 text-[10px] text-[#929bad]">Your planner task reminders</p></div><button onClick={() => setNotificationsOpen(false)} aria-label="Close notifications" className="rounded-lg p-1.5 text-[#8792a5] hover:bg-[#f5f7fb]"><X size={15}/></button></div>
                <div className="mt-3 rounded-xl bg-[#f7f8fc] p-3"><div className="text-xs font-semibold text-[#34415a]">{tasks.filter(task => !task.done).length === 0 ? "You're all caught up" : `${tasks.filter(task => !task.done).length} pending ${tasks.filter(task => !task.done).length === 1 ? "task" : "tasks"}`}</div><p className="mt-1 text-[10px] leading-4 text-[#929bad]">These are in-app reminders from your saved planner. Push notifications are not enabled yet.</p></div>
                {tasks.filter(task => !task.done).length > 0 ? <div className="mt-3 space-y-2">{tasks.filter(task => !task.done).slice(0, 4).map(task => <button key={task.id} onClick={() => { setActiveNav("Study Planner"); setNotificationsOpen(false); }} className="flex w-full items-start gap-2 rounded-lg p-2 text-left hover:bg-[#f7f8fc]"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#5578f6]"/><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-[#34415a]">{task.title}</span><span className="mt-0.5 block text-[10px] text-[#929bad]">{task.subject} · {task.date || "Date not set"} · {task.time}</span></span></button>)}</div> : <p className="py-4 text-center text-xs text-[#929bad]">No pending planner tasks.</p>}
                <button onClick={() => { setActiveNav("Study Planner"); setNotificationsOpen(false); }} className="mt-3 w-full rounded-lg bg-[#eef2ff] px-3 py-2.5 text-xs font-semibold text-[#5578f6] hover:bg-[#e4eaff]">Open study planner</button>
              </div>}
            </div>
            <div className="relative">
              <button onClick={() => { setProfileOpen(open => !open); setNotificationsOpen(false); setSearchOpen(false); }} aria-label="Open profile menu" aria-expanded={profileOpen} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8edff] text-xs font-bold text-[#4e69d7] ring-2 ring-transparent hover:ring-[#cbd6ff]">{displayName.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()).join("") || "U"}</button>
              {profileOpen && <div className="absolute right-0 top-12 z-[60] w-[245px] rounded-2xl border border-[#e8edf4] bg-white p-3 shadow-xl">
                <div className="flex items-center gap-3 border-b border-[#f0f2f6] px-2 pb-3"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8edff] text-xs font-bold text-[#4e69d7]">{displayName.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()).join("") || "U"}</div><div className="min-w-0"><div className="truncate text-xs font-bold text-[#34415a]">{displayName}</div><div className="text-[10px] text-[#929bad]">Personal workspace</div></div></div>
                <div className="px-2 py-3"><div className="text-[10px] font-semibold uppercase tracking-wide text-[#929bad]">Account status</div><p className="mt-1 break-all text-[11px] leading-4 text-[#66728a]">{accountEmail || "Signed-in account"} · Supabase connected</p></div>
                <button onClick={() => { setActiveNav("Settings"); setProfileOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-xs font-semibold text-[#43516b] hover:bg-[#f5f7fb]"><Settings size={15}/> Open settings</button>
                <button onClick={handleSignOut} className="mt-1 flex w-full items-center rounded-lg px-2 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50">Sign out</button>
                <button onClick={() => setProfileOpen(false)} className="mt-1 w-full rounded-lg px-2 py-2 text-left text-[11px] text-[#929bad] hover:bg-[#f5f7fb]">Close menu</button>
              </div>}
            </div>
          </div>
        </header>

        <div className="page-wrap mx-auto max-w-[1500px] px-8 py-7">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div><div className="mb-2 text-[13px] font-medium text-[#8a94a7]">{dateLabel}</div><h1 className="text-[26px] font-bold tracking-tight text-[#172033]">{greeting()}, {displayName.trim().split(/\s+/)[0] || "there"} <span>👋</span></h1><p className="mt-1.5 text-[13px] text-[#8a94a7]">Here&apos;s your learning overview. Keep your momentum going.</p></div>
            <button onClick={() => {setTargetDraft(String(target));setShowTarget(true);}} className="flex items-center gap-2 rounded-xl border border-[#e6eaf1] bg-white px-4 py-2.5 text-xs font-semibold text-[#43516b] shadow-sm hover:bg-slate-50"><Target size={15} className="text-[#5578f6]"/>Daily target <b>{target}h</b><ChevronDown size={14}/></button>
          </div>

          {activeNav !== "Dashboard" && activeNav !== "Study Timer" && activeNav !== "Study Planner" && activeNav !== "Subjects & Topics" && activeNav !== "Learning Progress" && activeNav !== "My Notes" && activeNav !== "Excel Management" && activeNav !== "Analytics & Reports" && activeNav !== "Settings" && activeNav !== "Notifications" && <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-800"><b>{activeNav}</b> is included in the application roadmap. This module will be implemented in a later phase.</div>}

          {activeNav === "Study Planner" ? (
            <PlannerPanel tasks={tasks} onTasksChange={setTasks} onToggleTask={toggleTask} />
          ) : activeNav === "Study Timer" ? (
            <StudyTimerPanel tasks={tasks} subjectNames={studySubjects.map(item => item.name)} onSessionSaved={(seconds) => setTodayHours(hours => Number((hours + seconds / 3600).toFixed(2)))} />
          ) : activeNav === "Subjects & Topics" ? (
            <SubjectsTopicsPanel subjects={studySubjects} onChange={setStudySubjects} />
          ) : activeNav === "Learning Progress" ? (
            <LearningProgressPanel subjects={studySubjects} />
          ) : activeNav === "My Notes" ? (
            <NotesPanel subjects={studySubjects} />
          ) : activeNav === "Excel Management" ? (
            <ExcelManagementPanel />
          ) : activeNav === "Analytics & Reports" ? (
            <AnalyticsPanel subjects={studySubjects} tasks={tasks} />
          ) : activeNav === "Settings" ? (
            <SettingsPanel target={target} onTargetChange={setTarget} displayName={displayName} onDisplayNameChange={handleDisplayNameChange} />
          ) : activeNav === "Notifications" ? (
            <NotificationsPanel tasks={tasks} />
          ) : (
          <>
          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric title="Study time today" value={`${todayHours.toFixed(1)}h`} sub="Across all subjects" icon={Clock3} tint="blue" trend="+12.5%" />
            <Metric title="Daily target" value={`${progress}%`} sub={`${Math.max(0, target - todayHours).toFixed(1)}h left to reach goal`} icon={Target} tint="purple" trend="On track" />
            <Metric title="Tasks completed" value={`${completed}/${tasks.length}`} sub={`${tasks.length - completed} tasks remaining`} icon={Check} tint="green" trend={`${tasks.length ? Math.round(completed/tasks.length*100) : 0}% done`} />
            <Metric title="Current streak" value="4 days" sub="Keep the streak alive" icon={Flame} tint="orange" trend="Best: 7 days" />
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.65fr_1fr]">
            <section className="card p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between"><div><h2 className="text-[15px] font-bold text-[#202b40]">Study activity</h2><p className="mt-1 text-xs text-[#929bad]">Your focused hours over the last 7 days</p></div><button className="rounded-lg border border-[#edf0f5] px-3 py-2 text-[11px] font-medium text-[#65718a]">This week <ChevronDown size={12} className="ml-1 inline"/></button></div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%"><AreaChart data={weekly} margin={{top: 8,right: 5,left: -22,bottom: 0}}><defs><linearGradient id="studyGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5578f6" stopOpacity={0.22}/><stop offset="95%" stopColor="#5578f6" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#eef1f6" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:11,fill:"#98a1b2"}} dy={10}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:10,fill:"#98a1b2"}}/><Tooltip contentStyle={{borderRadius:12,border:"1px solid #edf0f5",fontSize:12}} formatter={(v) => [`${v}h`, "Study time"]}/><Area type="monotone" dataKey="hours" stroke="#5578f6" strokeWidth={2.5} fill="url(#studyGradient)" activeDot={{r:5}}/></AreaChart></ResponsiveContainer>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#f0f2f6] pt-4"><div><div className="text-[11px] text-[#929bad]">Total this week</div><div className="mt-1 text-xl font-bold text-[#202b40]">18.5h <span className="ml-1 text-[11px] font-medium text-emerald-600">↑ 8.2%</span></div></div><div className="text-right"><div className="text-[11px] text-[#929bad]">Daily average</div><div className="mt-1 text-xl font-bold text-[#202b40]">2.6h</div></div></div>
            </section>
            <section className="card p-5 sm:p-6">
              <div className="mb-5"><h2 className="text-[15px] font-bold text-[#202b40]">Daily goal</h2><p className="mt-1 text-xs text-[#929bad]">Your progress towards today&apos;s target</p></div>
              <div className="flex flex-col items-center py-3">
                <div className="relative flex h-[166px] w-[166px] items-center justify-center rounded-full" style={{background:`conic-gradient(#5578f6 ${progress}%, #edf0f6 0)`}}>
                  <div className="flex h-[136px] w-[136px] flex-col items-center justify-center rounded-full bg-white"><span className="text-[31px] font-bold tracking-tight text-[#202b40]">{progress}%</span><span className="mt-1 text-[10px] text-[#929bad]">completed</span></div>
                </div>
                <div className="mt-4 text-center"><div className="text-[13px] font-semibold text-[#34415a]">{todayHours.toFixed(1)} of {target} hours</div><div className="mt-1 text-[11px] text-[#929bad]">{progress >= 100 ? "Daily goal achieved. Excellent work!" : `${(target-todayHours).toFixed(1)} hours to go. You can do it!`}</div></div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#f0f2f6] pt-4"><div><div className="text-[10px] text-[#929bad]">Focused time</div><div className="mt-1 text-sm font-bold text-[#34415a]">{todayHours.toFixed(1)}h</div></div><div><div className="text-[10px] text-[#929bad]">Remaining</div><div className="mt-1 text-sm font-bold text-[#34415a]">{Math.max(0,target-todayHours).toFixed(1)}h</div></div></div>
            </section>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_1fr]">
            <section className="card p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[15px] font-bold text-[#202b40]">Today&apos;s schedule</h2><p className="mt-1 text-xs text-[#929bad]">Stay focused on what matters</p></div><button onClick={() => setActiveNav("Study Planner")} className="flex items-center gap-1 text-[11px] font-semibold text-[#5578f6]">View planner <ArrowRight size={13}/></button></div>
              <div className="space-y-3">
                {tasks.map((task, i) => <div key={task.id} className={`flex items-center gap-3 rounded-xl border px-3 py-3 ${task.done ? "border-[#edf0f5] bg-[#fafbfd]" : "border-[#edf0f5] bg-white"}`}>
                  <button onClick={() => toggleTask(task.id)} aria-label={task.done ? "Mark task incomplete" : "Mark task complete"} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${task.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-[#cbd3e0] text-transparent hover:border-[#5578f6]"}`}><Check size={12}/></button>
                  <div className="min-w-0 flex-1"><div className={`truncate text-xs font-semibold ${task.done ? "text-[#9ba4b3] line-through" : "text-[#34415a]"}`}>{task.title}</div><div className="mt-1 text-[10px] text-[#9aa3b2]">{task.subject} <span className="mx-1">·</span>{task.time}</div></div>
                  <span className={`hidden rounded-md px-2 py-1 text-[9px] font-semibold sm:inline ${task.priority === "High" ? "bg-rose-50 text-rose-600" : task.priority === "Medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{task.priority}</span>
                  <span className="text-[10px] font-semibold text-[#7e899e]">{task.duration}</span>
                </div>)}
              </div>
              <button onClick={() => setActiveNav("Study Planner")} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#dce2ed] py-3 text-[11px] font-semibold text-[#75819a] hover:border-[#5578f6] hover:text-[#5578f6]"><Plus size={14}/>Manage study tasks</button>
            </section>

            <section className="card p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[15px] font-bold text-[#202b40]">Subject progress</h2><p className="mt-1 text-xs text-[#929bad]">Learning progress by category</p></div><button onClick={() => setActiveNav("Learning Progress")} className="text-[11px] font-semibold text-[#5578f6]">Details</button></div>
              <div className="space-y-5">{dashboardSubjectSamples.map(s => <div key={s.name}><div className="mb-2 flex items-center justify-between"><div><div className="text-xs font-semibold text-[#34415a]">{s.name}</div><div className="mt-0.5 text-[10px] text-[#9aa3b2]">{s.detail}</div></div><div className="text-right"><div className="text-xs font-bold text-[#34415a]">{s.percent}%</div><div className="text-[10px] text-[#9aa3b2]">{s.hours} studied</div></div></div><div className="progress-track"><div className="progress-fill" style={{width:`${s.percent}%`,background:s.color}}/></div></div>)}</div>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1fr]">
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[15px] font-bold text-[#202b40]">Quick study timer</h2><p className="mt-1 text-xs text-[#929bad]">Capture a focused study session</p></div><div className="rounded-lg bg-[#eef2ff] p-2 text-[#5578f6]"><Timer size={17}/></div></div>
              <div className="rounded-xl bg-[#f7f8fc] px-4 py-5 text-center"><div className="font-mono text-[35px] font-semibold tracking-[.08em] text-[#202b40]">{timerLabel}</div><div className="mt-1 text-[10px] text-[#929bad]">{timerRunning ? "Timer is running" : "Ready when you are"}</div><div className="mt-4 flex justify-center gap-2">{!timerRunning ? <button onClick={startTimer} className="flex items-center gap-2 rounded-lg bg-[#5578f6] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4568e6]"><Play size={14} fill="currentColor"/>Start</button> : <button onClick={pauseTimer} className="rounded-lg bg-[#202b40] px-5 py-2.5 text-xs font-semibold text-white">Pause</button>}<button onClick={stopTimer} className="rounded-lg border border-[#e2e7f0] bg-white px-4 py-2.5 text-xs font-semibold text-[#66728a]">Stop & save</button></div></div>
              <p className="mt-3 text-[10px] leading-4 text-[#9aa3b2]">Phase 1 timer uses saved timestamps and browser storage. Sessions will be linked to your account database in Phase 2–5.</p>
            </section>
            <section className="card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[15px] font-bold text-[#202b40]">Weekly consistency</h2><p className="mt-1 text-xs text-[#929bad]">A quick look at your study rhythm</p></div><div className="rounded-lg bg-[#ecfbf6] p-2 text-[#20a67e]"><Activity size={17}/></div></div>
              <div className="h-[160px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekly} margin={{top:8,right:5,left:-25,bottom:0}}><CartesianGrid stroke="#eef1f6" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:10,fill:"#98a1b2"}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:10,fill:"#98a1b2"}}/><Tooltip contentStyle={{borderRadius:12,border:"1px solid #edf0f5",fontSize:12}} formatter={(v) => [`${v}h`, "Study time"]}/><Bar dataKey="hours" fill="#20b89a" radius={[5,5,0,0]} maxBarSize={25}/></BarChart></ResponsiveContainer></div>
              <div className="mt-2 flex items-center gap-2 text-[11px] text-[#7e899e]"><TrendingUp size={14} className="text-emerald-600"/>You studied on 7 days this week in this sample view.</div>
            </section>
          </div>
          </>
          )}
          <div className="mt-6 text-center text-[10px] text-[#a4acba]">My Study OS · Planner data is linked to your Supabase account</div>
        </div>
      </main>
      <nav className="mobile-nav fixed bottom-0 left-0 right-0 z-30 hidden justify-around border-t border-[#e9edf4] bg-white px-2 py-2 shadow-[0_-6px_24px_rgba(22,34,60,.05)]">
        {[{label:"Home",icon:LayoutDashboard,nav:"Dashboard"},{label:"Planner",icon:CalendarDays,nav:"Study Planner"},{label:"Timer",icon:Timer,nav:"Study Timer"},{label:"Progress",icon:TrendingUp,nav:"Learning Progress"}].map(item => <button key={item.nav} onClick={() => setActiveNav(item.nav)} className={`flex min-w-[58px] flex-col items-center gap-1 rounded-lg px-3 py-1 text-[9px] ${activeNav === item.nav ? "text-[#5578f6]" : "text-[#98a1b2]"}`}><item.icon size={18}/>{item.label}</button>)}
      </nav>
      {showTarget && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101b33]/35 p-4"><div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-4 flex items-center justify-between"><h3 className="font-bold text-[#202b40]">Daily study target</h3><button onClick={() => setShowTarget(false)}><X size={18}/></button></div><label className="mb-2 block text-xs font-medium text-[#66728a]">Target hours per day</label><input type="number" min="0.5" max="16" step="0.5" value={targetDraft} onChange={e => setTargetDraft(e.target.value)} className="w-full rounded-xl border border-[#e2e7f0] px-4 py-3 text-sm outline-none focus:border-[#5578f6]"/><div className="mt-5 flex justify-end gap-2"><button onClick={() => setShowTarget(false)} className="rounded-lg px-4 py-2 text-xs font-semibold text-[#66728a]">Cancel</button><button onClick={() => {const n=Number(targetDraft);if(n>0 && n<=16){setTarget(n);setShowTarget(false);}}} className="rounded-lg bg-[#5578f6] px-4 py-2 text-xs font-semibold text-white">Save target</button></div></div></div>}
    </div>
  );
}

function PlannerPanel({ tasks, onTasksChange, onToggleTask }: { tasks: Task[]; onTasksChange: (tasks: Task[]) => void; onToggleTask: (id: number) => void }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("All");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Python");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [priority, setPriority] = useState<Task["priority"]>("Medium");
  const [date, setDate] = useState(getLocalDateString());
  const [formError, setFormError] = useState("");

  function resetForm() {
    setTitle(""); setSubject("Python"); setStartTime("09:00"); setEndTime("10:00");
    setPriority("Medium"); setDate(getLocalDateString());
    setEditingId(null); setShowForm(false); setFormError("");
  }
  function editTask(task: Task) {
    setEditingId(task.id); setTitle(task.title); setSubject(task.subject);
    setStartTime(task.time.split(" – ")[0] || "09:00");
    setEndTime(task.time.split(" – ")[1] || "10:00");
    setPriority(task.priority); setDate(task.date || getLocalDateString());
    setShowForm(true); setFormError("");
  }

  // Legacy starter tasks without a date are treated as today's tasks.
  // New tasks are compared only against tasks on the same calendar date.
  const conflictingTasks = tasks.filter(existing => {
    if (existing.id === editingId) return false;
    const existingDate = existing.date || getLocalDateString();
    if (existingDate !== date) return false;
    const range = getTaskMinutes(existing.time);
    if (!range) return false;
    const newStart = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5));
    const newEnd = Number(endTime.slice(0, 2)) * 60 + Number(endTime.slice(3, 5));
    return newStart < range[1] && newEnd > range[0];
  });

  function saveTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) { setFormError("Enter a task title."); return; }
    if (endTime <= startTime) { setFormError("End time must be later than start time."); return; }
    if (conflictingTasks.length > 0) {
      setFormError("This time overlaps with another task. Choose a different time slot before saving.");
      return;
    }
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const mins = (eh * 60 + em) - (sh * 60 + sm);
    const duration = mins >= 60 ? `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ""}` : `${mins}m`;
    const task: Task = { id: editingId ?? Date.now(), title: title.trim(), subject: subject.trim() || "General", time: `${startTime} – ${endTime}`, duration, done: editingId ? (tasks.find(t => t.id === editingId)?.done ?? false) : false, priority, date };
    onTasksChange(editingId ? tasks.map(t => t.id === editingId ? task : t) : [task, ...tasks]);
    resetForm();
  }
  const visibleTasks = tasks.filter(t => filter === "All" || (filter === "Completed" ? t.done : !t.done));
  return <section className="card p-5 sm:p-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-[17px] font-bold text-[#202b40]">My Study Planner</h2><p className="mt-1 text-xs text-[#929bad]">Create and manage your study tasks. Your planner is saved to your Supabase account.</p></div>
      <button onClick={() => {resetForm();setShowForm(true);}} className="flex items-center gap-2 rounded-xl bg-[#5578f6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4568e6]"><Plus size={15}/> Add task</button>
    </div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex gap-2">{["All", "Pending", "Completed"].map(f => <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${filter === f ? "bg-[#eaf0ff] text-[#5578f6]" : "bg-[#f7f8fb] text-[#7f8aa0]"}`}>{f}</button>)}</div>
      <span className="text-[11px] text-[#929bad]">{tasks.length} total · {tasks.filter(t => t.done).length} completed</span>
    </div>
    {showForm && <form onSubmit={saveTask} className="mb-5 rounded-xl border border-[#e4eaff] bg-[#f8faff] p-4">
      <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold text-[#34415a]">{editingId ? "Edit study task" : "New study task"}</h3><button type="button" onClick={resetForm} aria-label="Close form"><X size={17}/></button></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-[11px] font-medium text-[#66728a] sm:col-span-2">Task title<input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Practise Python functions" className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6]"/></label>
        <label className="text-[11px] font-medium text-[#66728a]">Subject<input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Python, DSA, DevOps..." className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6]"/></label>
        <label className="text-[11px] font-medium text-[#66728a]">Study date<input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6]"/></label>
        <label className="text-[11px] font-medium text-[#66728a]">Start time<input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6]"/></label>
        <label className="text-[11px] font-medium text-[#66728a]">End time<input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6]"/></label>
        <label className="text-[11px] font-medium text-[#66728a]">Priority<select value={priority} onChange={e => setPriority(e.target.value as Task["priority"])} className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a]"><option>High</option><option>Medium</option><option>Low</option></select></label>
      </div>
      {conflictingTasks.length > 0 && <div role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
        <div className="flex items-center gap-2 text-xs font-bold text-rose-700"><span aria-hidden="true">⚠</span> Schedule conflict detected</div>
        <p className="mt-1 text-[11px] text-rose-700">This time overlaps with the following scheduled task{conflictingTasks.length > 1 ? "s" : ""}. Choose another time slot.</p>
        <ul className="mt-2 space-y-1">{conflictingTasks.map(task => <li key={task.id} className="text-[11px] text-rose-800"><strong>{task.title}</strong> · {task.time}</li>)}</ul>
      </div>}
      {formError && <p role="alert" className="mt-3 text-xs text-rose-600">{formError}</p>}
      <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={resetForm} className="rounded-lg px-3 py-2 text-xs font-semibold text-[#66728a]">Cancel</button><button type="submit" className="rounded-lg bg-[#5578f6] px-4 py-2 text-xs font-semibold text-white">{editingId ? "Save changes" : "Create task"}</button></div>
    </form>}
    <div className="space-y-3">{visibleTasks.length ? visibleTasks.map(task => <div key={task.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#edf0f5] bg-white px-3 py-3">
      <button onClick={() => onToggleTask(task.id)} aria-label={task.done ? "Mark incomplete" : "Mark completed"} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${task.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-[#cbd3e0] text-transparent hover:border-[#5578f6]"}`}><Check size={12}/></button>
      <div className="min-w-0 flex-1"><div className={`text-xs font-semibold ${task.done ? "text-[#9ba4b3] line-through" : "text-[#34415a]"}`}>{task.title}</div><div className="mt-1 text-[10px] text-[#929bad]">{task.subject} · {task.date || "Date not set"} · {task.time} · {task.duration}</div></div>
      <span className={`rounded-md px-2 py-1 text-[9px] font-semibold ${task.priority === "High" ? "bg-rose-50 text-rose-600" : task.priority === "Medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{task.priority}</span>
      <button onClick={() => editTask(task)} className="rounded-lg p-2 text-[#7f8aa0] hover:bg-[#f2f5fb]" aria-label="Edit task"><Settings size={14}/></button>
      <button onClick={() => { if (window.confirm(`Delete “${task.title}”?`)) onTasksChange(tasks.filter(t => t.id !== task.id)); }} className="rounded-lg p-2 text-[#a0a9b8] hover:bg-rose-50 hover:text-rose-600" aria-label="Delete task"><X size={15}/></button>
    </div>) : <div className="rounded-xl border border-dashed border-[#dce2ed] py-12 text-center"><CalendarDays size={25} className="mx-auto text-[#aab3c2]"/><p className="mt-3 text-xs font-semibold text-[#66728a]">No tasks in this view</p><p className="mt-1 text-[11px] text-[#9aa3b2]">Add a task or change the filter.</p></div>}</div>
    <p className="mt-4 text-[10px] leading-4 text-[#9aa3b2]">Your planner tasks are linked to your signed-in Supabase account. Your browser copy is also kept as a local backup.</p>
  </section>;
}

function SubjectsTopicsPanel({ subjects, onChange }: { subjects: StudySubject[]; onChange: (next: StudySubject[]) => void }) {
  const [selectedId, setSelectedId] = useState<number | null>(subjects[0]?.id ?? null);
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [subjectName, setSubjectName] = useState("");
  const [subjectDescription, setSubjectDescription] = useState("");
  const [subjectColor, setSubjectColor] = useState("#5578f6");
  const [topicTitle, setTopicTitle] = useState("");
  const [editingTopicId, setEditingTopicId] = useState<number | null>(null);
  const [topicDraft, setTopicDraft] = useState("");
  const [error, setError] = useState("");

  const selected = subjects.find(item => item.id === selectedId) ?? subjects[0] ?? null;
  const allTopics = subjects.reduce((sum, item) => sum + item.topics.length, 0);
  const completedTopics = subjects.reduce((sum, item) => sum + item.topics.filter(topic => topic.status === "Completed").length, 0);
  const overall = allTopics ? Math.round(completedTopics / allTopics * 100) : 0;
  const selectedProgress = selected?.topics.length ? Math.round(selected.topics.filter(topic => topic.status === "Completed").length / selected.topics.length * 100) : 0;

  function saveSubject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = subjectName.trim();
    if (!name) { setError("Enter a subject name."); return; }
    if (subjects.some(item => item.name.toLowerCase() === name.toLowerCase() && item.id !== editingSubjectId)) { setError("A subject with this name already exists."); return; }
    if (editingSubjectId !== null) {
      onChange(subjects.map(item => item.id === editingSubjectId ? { ...item, name, description: subjectDescription.trim(), color: subjectColor } : item));
    } else {
      const id = Date.now();
      onChange([...subjects, { id, name, description: subjectDescription.trim(), color: subjectColor, topics: [] }]);
      setSelectedId(id);
    }
    setShowSubjectForm(false); setEditingSubjectId(null); setSubjectName(""); setSubjectDescription(""); setSubjectColor("#5578f6"); setError("");
  }

  function beginEditSubject(item: StudySubject) {
    setEditingSubjectId(item.id); setSubjectName(item.name); setSubjectDescription(item.description); setSubjectColor(item.color); setShowSubjectForm(true); setError("");
  }

  function addTopic(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected || !topicTitle.trim()) return;
    if (selected.topics.some(topic => topic.title.toLowerCase() === topicTitle.trim().toLowerCase())) { setError("This topic already exists in the selected subject."); return; }
    onChange(subjects.map(item => item.id === selected.id ? { ...item, topics: [...item.topics, { id: Date.now(), title: topicTitle.trim(), status: "Not started", confidence: 1, revisions: 0 }] } : item));
    setTopicTitle(""); setError("");
  }

  function updateTopic(topicId: number, patch: Partial<StudyTopic>) {
    if (!selected) return;
    onChange(subjects.map(item => item.id === selected.id ? { ...item, topics: item.topics.map(topic => topic.id === topicId ? { ...topic, ...patch } : topic) } : item));
  }

  function deleteTopic(topicId: number) {
    if (!selected) return;
    const topic = selected.topics.find(item => item.id === topicId);
    if (topic && window.confirm(`Delete topic “${topic.title}”?`)) onChange(subjects.map(item => item.id === selected.id ? { ...item, topics: item.topics.filter(item => item.id !== topicId) } : item));
  }

  function deleteSubject(item: StudySubject) {
    if (!window.confirm(`Delete “${item.name}” and all its topics? This cannot be undone.`)) return;
    const next = subjects.filter(subject => subject.id !== item.id);
    onChange(next);
    if (selectedId === item.id) setSelectedId(next[0]?.id ?? null);
  }

  return <div className="space-y-5">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="card p-5"><div className="text-[11px] text-[#929bad]">Total subjects</div><div className="mt-2 text-2xl font-bold text-[#202b40]">{subjects.length}</div><div className="mt-1 text-[10px] text-[#929bad]">Your learning areas</div></div>
      <div className="card p-5"><div className="text-[11px] text-[#929bad]">Topics tracked</div><div className="mt-2 text-2xl font-bold text-[#202b40]">{allTopics}</div><div className="mt-1 text-[10px] text-[#929bad]">Across all subjects</div></div>
      <div className="card p-5"><div className="text-[11px] text-[#929bad]">Topics completed</div><div className="mt-2 text-2xl font-bold text-[#202b40]">{overall}%</div><div className="mt-2 h-1.5 rounded-full bg-[#edf0f6]"><div className="h-1.5 rounded-full bg-[#20b89a]" style={{ width: `${overall}%` }}/></div></div>
    </div>
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_1fr]">
      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-bold text-[#202b40]">My subjects</h2><p className="mt-1 text-[11px] text-[#929bad]">Organize your learning areas</p></div><button onClick={() => { setEditingSubjectId(null); setSubjectName(""); setSubjectDescription(""); setShowSubjectForm(true); setError(""); }} className="rounded-lg bg-[#eef2ff] p-2 text-[#5578f6]" aria-label="Add subject"><Plus size={16}/></button></div>
        <div className="space-y-2">{subjects.map(item => {
          const pct = item.topics.length ? Math.round(item.topics.filter(topic => topic.status === "Completed").length / item.topics.length * 100) : 0;
          return <button key={item.id} onClick={() => { setSelectedId(item.id); setError(""); }} className={`w-full rounded-xl border p-3 text-left transition ${selected?.id === item.id ? "border-[#cbd6ff] bg-[#f6f8ff]" : "border-[#edf0f5] hover:bg-[#fafbfd]"}`}>
            <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }}/><span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#34415a]">{item.name}</span><span className="text-[10px] text-[#929bad]">{pct}%</span></div>
            <p className="mt-1 truncate pl-[18px] text-[10px] text-[#929bad]">{item.description || `${item.topics.length} topics`}</p>
            <div className="ml-[18px] mt-2 h-1 rounded-full bg-[#edf0f6]"><div className="h-1 rounded-full" style={{ width: `${pct}%`, background: item.color }}/></div>
          </button>;
        })}</div>
        {subjects.length === 0 && <p className="py-6 text-center text-xs text-[#929bad]">No subjects yet. Add your first subject.</p>}
      </section>
      <section className="card p-5 sm:p-6">
        {selected ? <>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3"><span className="mt-1 h-3 w-3 rounded-full" style={{ background: selected.color }}/><div><h2 className="text-[17px] font-bold text-[#202b40]">{selected.name}</h2><p className="mt-1 text-xs text-[#929bad]">{selected.description || "Track topics, confidence and revision progress."}</p><p className="mt-2 text-[11px] font-semibold text-[#66728a]">{selectedProgress}% complete · {selected.topics.filter(topic => topic.status === "Completed").length} of {selected.topics.length} topics</p></div></div>
            <div className="flex gap-1"><button onClick={() => beginEditSubject(selected)} className="rounded-lg p-2 text-[#7f8aa0] hover:bg-[#f2f5fb]" aria-label="Edit subject"><Pencil size={15}/></button><button onClick={() => deleteSubject(selected)} className="rounded-lg p-2 text-[#a0a9b8] hover:bg-rose-50 hover:text-rose-600" aria-label="Delete subject"><Trash2 size={15}/></button></div>
          </div>
          <div className="mb-5 h-2 rounded-full bg-[#edf0f6]"><div className="h-2 rounded-full transition-all" style={{ width: `${selectedProgress}%`, background: selected.color }}/></div>
          <form onSubmit={addTopic} className="mb-5 flex flex-col gap-2 sm:flex-row"><input value={topicTitle} onChange={e => setTopicTitle(e.target.value)} placeholder={`Add a topic to ${selected.name}...`} className="min-w-0 flex-1 rounded-lg border border-[#e2e7f0] px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6]"/><button type="submit" className="flex items-center justify-center gap-2 rounded-lg bg-[#5578f6] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={14}/>Add topic</button></form>
          {selected.topics.length ? <div className="space-y-3">{selected.topics.map(topic => <div key={topic.id} className="rounded-xl border border-[#edf0f5] p-3">
            <div className="flex flex-wrap items-center gap-2"><div className="min-w-0 flex-1"><div className="text-xs font-semibold text-[#34415a]">{topic.title}</div><div className="mt-1 text-[10px] text-[#929bad]">{topic.revisions} revision{topic.revisions === 1 ? "" : "s"} logged</div></div>
              <select aria-label={`Status for ${topic.title}`} value={topic.status} onChange={e => updateTopic(topic.id, { status: e.target.value as TopicStatus })} className="rounded-lg border border-[#e2e7f0] bg-white px-2 py-1.5 text-[10px] text-[#52617b]"><option>Not started</option><option>In progress</option><option>Completed</option></select>
              <button onClick={() => updateTopic(topic.id, { revisions: topic.revisions + 1 })} className="flex items-center gap-1 rounded-lg bg-[#f7f8fc] px-2 py-1.5 text-[10px] font-semibold text-[#66728a] hover:bg-[#eef2ff]" title="Log a revision"><RotateCw size={12}/>Revise</button>
              <button onClick={() => { setEditingTopicId(topic.id); setTopicDraft(topic.title); }} className="rounded-lg p-1.5 text-[#7f8aa0] hover:bg-[#f2f5fb]" aria-label="Rename topic"><Pencil size={13}/></button>
              <button onClick={() => deleteTopic(topic.id)} className="rounded-lg p-1.5 text-[#a0a9b8] hover:bg-rose-50 hover:text-rose-600" aria-label="Delete topic"><X size={14}/></button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-[10px] text-[#7f8aa0]">Confidence <select value={topic.confidence} onChange={e => updateTopic(topic.id, { confidence: Number(e.target.value) })} className="rounded-md border border-[#e2e7f0] bg-white px-2 py-1 text-[10px] text-[#52617b]">{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}/5</option>)}</select></label><div className="flex items-center gap-1" aria-label={`Confidence ${topic.confidence} out of 5`}>{[1,2,3,4,5].map(n => <span key={n} className={`h-1.5 w-5 rounded-full ${n <= topic.confidence ? "bg-[#5578f6]" : "bg-[#e8edf4]"}`}/>)}</div></div>
            {editingTopicId === topic.id && <form onSubmit={e => { e.preventDefault(); if (topicDraft.trim()) updateTopic(topic.id, { title: topicDraft.trim() }); setEditingTopicId(null); }} className="mt-3 flex gap-2"><input autoFocus value={topicDraft} onChange={e => setTopicDraft(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs"/><button className="rounded-lg bg-[#5578f6] px-3 py-2 text-xs font-semibold text-white">Save</button><button type="button" onClick={() => setEditingTopicId(null)} className="rounded-lg px-2 text-xs text-[#929bad]">Cancel</button></form>}
          </div>)}</div> : <div className="rounded-xl border border-dashed border-[#dce2ed] py-10 text-center"><BookOpenCheck size={25} className="mx-auto text-[#aab3c2]"/><p className="mt-3 text-xs font-semibold text-[#66728a]">No topics added yet</p><p className="mt-1 text-[11px] text-[#9aa3b2]">Add your first topic using the field above.</p></div>}
        </> : <div className="py-16 text-center"><BookOpen size={28} className="mx-auto text-[#aab3c2]"/><p className="mt-3 text-sm font-semibold text-[#66728a]">Select or create a subject</p></div>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      </section>
    </div>
    {showSubjectForm && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#101b33]/40 p-4"><form onSubmit={saveSubject} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-4 flex items-center justify-between"><div><h3 className="text-base font-bold text-[#202b40]">{editingSubjectId ? "Edit subject" : "Add a subject"}</h3><p className="mt-1 text-[11px] text-[#929bad]">Create a learning area and organize its topics.</p></div><button type="button" onClick={() => setShowSubjectForm(false)} aria-label="Close"><X size={18}/></button></div><label className="mb-3 block text-[11px] font-medium text-[#66728a]">Subject name<input autoFocus required value={subjectName} onChange={e => setSubjectName(e.target.value)} placeholder="e.g. Machine Learning" className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2.5 text-xs"/></label><label className="mb-3 block text-[11px] font-medium text-[#66728a]">Description<input value={subjectDescription} onChange={e => setSubjectDescription(e.target.value)} placeholder="What will you study?" className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2.5 text-xs"/></label><label className="mb-4 block text-[11px] font-medium text-[#66728a]">Subject color<input type="color" value={subjectColor} onChange={e => setSubjectColor(e.target.value)} className="mt-1 block h-10 w-16 cursor-pointer rounded border border-[#e2e7f0] p-1"/></label>{error && <p className="mb-3 text-xs text-rose-600">{error}</p>}<div className="flex justify-end gap-2"><button type="button" onClick={() => setShowSubjectForm(false)} className="rounded-lg px-3 py-2 text-xs text-[#66728a]">Cancel</button><button type="submit" className="rounded-lg bg-[#5578f6] px-4 py-2 text-xs font-semibold text-white">{editingSubjectId ? "Save changes" : "Create subject"}</button></div></form></div>}
    <p className="text-[10px] leading-4 text-[#9aa3b2]">Subjects and topics are saved in this browser. Timer subject suggestions now include your saved subjects. Supabase sync will be added in a later phase.</p>
  </div>;
}


function LearningProgressPanel({ subjects }: { subjects: StudySubject[] }) {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [range, setRange] = useState<"7" | "30">("7");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProgressSessions() {
      try {
        // Read timer sessions for the currently signed-in Supabase account.
        const timerData = await loadStudyData<{ sessions: StudySession[]; focusCount?: number }>("timer");
        if (cancelled) return;
        if (timerData && Array.isArray(timerData.sessions)) {
          setSessions(timerData.sessions);
        } else {
          setSessions([]);
        }
      } catch (error) {
        console.error("Could not load Learning Progress sessions from Supabase:", error);
        if (!cancelled) setSessions([]);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    void loadProgressSessions();
    return () => {
      cancelled = true;
    };
  }, []);

  const allTopics = subjects.flatMap(subject => subject.topics.map(topic => ({ ...topic, subjectName: subject.name, subjectColor: subject.color })));
  const completedTopics = allTopics.filter(topic => topic.status === "Completed").length;
  const inProgressTopics = allTopics.filter(topic => topic.status === "In progress").length;
  const notStartedTopics = allTopics.filter(topic => topic.status === "Not started").length;
  const completion = allTopics.length ? Math.round(completedTopics / allTopics.length * 100) : 0;
  const averageConfidence = allTopics.length ? (allTopics.reduce((sum, topic) => sum + topic.confidence, 0) / allTopics.length).toFixed(1) : "0.0";
  const revisionCount = allTopics.reduce((sum, topic) => sum + topic.revisions, 0);
  const focusSessions = sessions.filter(session => session.kind === "focus" || session.kind === "manual");
  const totalSeconds = focusSessions.reduce((sum, session) => sum + (Number(session.durationSeconds) || 0), 0);
  const formatHours = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const chartData = useMemo(() => {
    const days = Number(range);
    const now = new Date();
    return Array.from({ length: days }, (_, index) => {
      const day = new Date(now);
      day.setHours(0, 0, 0, 0);
      day.setDate(now.getDate() - (days - 1 - index));
      const next = new Date(day);
      next.setDate(day.getDate() + 1);
      const seconds = focusSessions.reduce((sum, session) => {
        const started = new Date(session.startedAt).getTime();
        return started >= day.getTime() && started < next.getTime() ? sum + (Number(session.durationSeconds) || 0) : sum;
      }, 0);
      return {
        day: days === 7 ? day.toLocaleDateString("en-IN", { weekday: "short" }) : day.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        hours: Number((seconds / 3600).toFixed(2))
      };
    });
  }, [focusSessions, range]);

  const subjectData = subjects.map(subject => {
    const topics = subject.topics;
    const done = topics.filter(topic => topic.status === "Completed").length;
    const percent = topics.length ? Math.round(done / topics.length * 100) : 0;
    const seconds = focusSessions.filter(session => session.subject.toLowerCase() === subject.name.toLowerCase()).reduce((sum, session) => sum + (Number(session.durationSeconds) || 0), 0);
    const confidence = topics.length ? (topics.reduce((sum, topic) => sum + topic.confidence, 0) / topics.length).toFixed(1) : "—";
    const revisions = topics.reduce((sum, topic) => sum + topic.revisions, 0);
    return { ...subject, total: topics.length, done, percent, seconds, confidence, revisions };
  });
  const needsAttention = allTopics.filter(topic => topic.status !== "Completed" && topic.confidence <= 2).sort((a, b) => a.confidence - b.confidence);
  const recentSessions = [...focusSessions].sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime()).slice(0, 6);

  return <div className="space-y-5">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric title="Overall topic completion" value={`${completion}%`} sub={`${completedTopics} of ${allTopics.length} topics completed`} icon={Target} tint="blue" trend={allTopics.length ? `${allTopics.length} tracked` : "No topics yet"}/>
      <Metric title="Study time recorded" value={formatHours(totalSeconds)} sub="From saved focus and manual sessions" icon={Clock3} tint="purple" trend={`${focusSessions.length} sessions`}/>
      <Metric title="Average confidence" value={`${averageConfidence}/5`} sub="Across all tracked topics" icon={TrendingUp} tint="green" trend={`${inProgressTopics} in progress`}/>
      <Metric title="Revisions logged" value={String(revisionCount)} sub="Revision counts from your topics" icon={RotateCw} tint="orange" trend={`${needsAttention.length} need attention`}/>
    </div>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[15px] font-bold text-[#202b40]">Study time trend</h2><p className="mt-1 text-xs text-[#929bad]">Actual saved focus and manual sessions</p></div><select value={range} onChange={e => setRange(e.target.value as "7" | "30")} className="rounded-lg border border-[#edf0f5] bg-white px-3 py-2 text-[11px] text-[#65718a]"><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></div>
        {totalSeconds > 0 ? <div className="h-[250px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 5, left: -22, bottom: 0 }}><CartesianGrid stroke="#eef1f6" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} interval={range === "30" ? 4 : 0} tick={{ fontSize: 10, fill: "#98a1b2" }}/><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#98a1b2" }} /><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #edf0f5", fontSize: 12 }} formatter={(value) => [`${value}h`, "Study time"]}/><Bar dataKey="hours" fill="#5578f6" radius={[5,5,0,0]} maxBarSize={28}/></BarChart></ResponsiveContainer></div> : <div className="flex h-[250px] flex-col items-center justify-center rounded-xl border border-dashed border-[#dce2ed] text-center"><Activity size={26} className="text-[#aab3c2]"/><p className="mt-3 text-xs font-semibold text-[#66728a]">No study sessions recorded yet</p><p className="mt-1 max-w-sm text-[11px] text-[#9aa3b2]">Complete a focus timer session or add a manual entry to see your real study-time trend here.</p></div>}
        <div className="mt-4 flex flex-wrap gap-4 border-t border-[#f0f2f6] pt-4 text-[11px] text-[#7f8aa0]"><span><b className="text-[#34415a]">{completedTopics}</b> completed</span><span><b className="text-[#34415a]">{inProgressTopics}</b> in progress</span><span><b className="text-[#34415a]">{notStartedTopics}</b> not started</span></div>
      </section>
      <section className="card p-5 sm:p-6">
        <h2 className="text-[15px] font-bold text-[#202b40]">Topic status breakdown</h2><p className="mt-1 text-xs text-[#929bad]">Based on your saved topic statuses</p>
        <div className="mt-6 space-y-5">{[{ label: "Completed", count: completedTopics, color: "#20b89a" }, { label: "In progress", count: inProgressTopics, color: "#5578f6" }, { label: "Not started", count: notStartedTopics, color: "#d5dbe6" }].map(item => <div key={item.label}><div className="mb-2 flex items-center justify-between"><span className="text-xs font-medium text-[#52617b]">{item.label}</span><span className="text-xs font-bold text-[#34415a]">{item.count} <span className="font-normal text-[#929bad]">({allTopics.length ? Math.round(item.count / allTopics.length * 100) : 0}%)</span></span></div><div className="h-2 overflow-hidden rounded-full bg-[#edf0f6]"><div className="h-full rounded-full" style={{ width: `${allTopics.length ? item.count / allTopics.length * 100 : 0}%`, background: item.color }}/></div></div>)}</div>
        <div className="mt-7 rounded-xl bg-[#f7f8fc] p-4"><div className="text-[11px] text-[#929bad]">Average topic confidence</div><div className="mt-1 text-2xl font-bold text-[#202b40]">{averageConfidence}<span className="text-sm font-medium text-[#929bad]"> / 5</span></div><div className="mt-1 text-[10px] text-[#929bad]">Self-reported confidence across saved topics</div></div>
      </section>
    </div>

    <section className="card p-5 sm:p-6">
      <div className="mb-5"><h2 className="text-[15px] font-bold text-[#202b40]">Subject-wise progress</h2><p className="mt-1 text-xs text-[#929bad]">Completion, study time and confidence calculated from your saved data</p></div>
      {subjectData.length ? <div className="space-y-4">{subjectData.map(subject => <div key={subject.id} className="rounded-xl border border-[#edf0f5] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: subject.color }}/><span className="text-xs font-semibold text-[#34415a]">{subject.name}</span></div><span className="text-xs font-bold text-[#34415a]">{subject.percent}%</span></div><div className="mt-2 h-2 rounded-full bg-[#edf0f6]"><div className="h-2 rounded-full" style={{ width: `${subject.percent}%`, background: subject.color }}/></div><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10px] text-[#929bad]"><span>{subject.done}/{subject.total} topics completed</span><span>{formatHours(subject.seconds)} studied</span><span>Confidence: {subject.confidence}/5</span><span>{subject.revisions} revisions</span></div></div>)}</div> : <div className="rounded-xl border border-dashed border-[#dce2ed] py-10 text-center"><BookOpen size={25} className="mx-auto text-[#aab3c2]"/><p className="mt-3 text-xs font-semibold text-[#66728a]">No subjects available</p><p className="mt-1 text-[11px] text-[#9aa3b2]">Add subjects and topics first to see learning progress.</p></div>}
    </section>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <section className="card p-5 sm:p-6"><h2 className="text-[15px] font-bold text-[#202b40]">Topics needing attention</h2><p className="mt-1 text-xs text-[#929bad]">Incomplete topics with confidence rated 1 or 2</p><div className="mt-4 space-y-2">{needsAttention.length ? needsAttention.map(topic => <div key={topic.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#fff8ef] px-3 py-3"><div className="min-w-0"><div className="truncate text-xs font-semibold text-[#34415a]">{topic.title}</div><div className="mt-1 text-[10px] text-[#929bad]">{topic.subjectName}</div></div><span className="shrink-0 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-amber-700">Confidence {topic.confidence}/5</span></div>) : <div className="rounded-xl bg-[#f7f8fc] px-3 py-5 text-center text-xs text-[#929bad]">No low-confidence incomplete topics. Nice work!</div>}</div></section>
      <section className="card p-5 sm:p-6"><h2 className="text-[15px] font-bold text-[#202b40]">Recent study sessions</h2><p className="mt-1 text-xs text-[#929bad]">Latest saved focus and manual entries</p><div className="mt-4 space-y-3">{recentSessions.length ? recentSessions.map(session => <div key={session.id} className="flex items-center justify-between gap-3 border-b border-[#f0f2f6] pb-3 last:border-0"><div className="min-w-0"><div className="truncate text-xs font-semibold text-[#34415a]">{session.subject || "General"}</div><div className="mt-1 truncate text-[10px] text-[#929bad]">{session.topic || "General study"} · {new Date(session.endedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div></div><span className="shrink-0 text-xs font-semibold text-[#34415a]">{formatHours(session.durationSeconds)}</span></div>) : <div className="rounded-xl bg-[#f7f8fc] px-3 py-5 text-center text-xs text-[#929bad]">No saved sessions yet.</div>}</div></section>
    </div>
    <p className="text-[10px] leading-4 text-[#9aa3b2]">Learning Progress uses your Supabase-synced Subjects & Topics and Study Timer sessions for the signed-in account. Your progress metrics are calculated from that account's saved data.</p>
  </div>;
}

function Metric({ title, value, sub, icon: Icon, tint, trend }: { title: string; value: string; sub: string; icon: React.ElementType; tint: string; trend: string }) {
  const styles: Record<string, {bg:string,fg:string}> = {blue:{bg:"#eef2ff",fg:"#5578f6"},purple:{bg:"#f3efff",fg:"#9674e8"},green:{bg:"#eafaf4",fg:"#20a67e"},orange:{bg:"#fff4e8",fg:"#e89a42"}};
  const c = styles[tint];
  return <div className="card p-5"><div className="flex items-center justify-between"><span className="text-[11px] font-medium text-[#8b95a8]">{title}</span><span className="rounded-xl p-2.5" style={{background:c.bg,color:c.fg}}><Icon size={17}/></span></div><div className="mt-3 text-[27px] font-bold tracking-tight text-[#202b40]">{value}</div><div className="mt-1 flex items-center justify-between gap-2"><span className="truncate text-[10px] text-[#9aa3b2]">{sub}</span><span className="shrink-0 text-[10px] font-semibold" style={{color:c.fg}}>{trend}</span></div></div>;
}


type StudySession = {
  id: number;
  subject: string;
  topic: string;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
  kind: "focus" | "manual";
  note?: string;
};

type TimerMode = "focus" | "short_break" | "long_break";

function StudyTimerPanel({ tasks, subjectNames, onSessionSaved }: { tasks: Task[]; subjectNames: string[]; onSessionSaved: (seconds: number) => void }) {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [focusCount, setFocusCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSubject, setManualSubject] = useState("");
  const [manualTopic, setManualTopic] = useState("");
  const [manualMinutes, setManualMinutes] = useState("30");
  const [manualDate, setManualDate] = useState(getLocalDateString());
  const [manualNote, setManualNote] = useState("");
  const [message, setMessage] = useState("");

  const modeSeconds = mode === "focus" ? focusMinutes * 60 : mode === "short_break" ? 5 * 60 : 15 * 60;
  const subjectOptions = Array.from(new Set([...subjectNames, ...tasks.map(t => t.subject)].filter(Boolean))).sort();
  const display = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  const totalFocusSeconds = sessions.reduce((sum, item) => sum + item.durationSeconds, 0);
  const subjectTotals = sessions.filter(item => item.kind === "focus" || item.kind === "manual").reduce<Record<string, number>>((acc, item) => {
    acc[item.subject || "General"] = (acc[item.subject || "General"] || 0) + item.durationSeconds;
    return acc;
  }, {});

  // Load this account's timer history from Supabase first.
  // If no cloud record exists, migrate its existing browser history once.
  useEffect(() => {
    let cancelled = false;

    async function loadTimerData() {
      try {
        const cloudTimer = await loadStudyData<{ sessions: StudySession[]; focusCount: number }>("timer");
        if (cancelled) return;

        if (cloudTimer && Array.isArray(cloudTimer.sessions)) {
          setSessions(cloudTimer.sessions);
          setFocusCount(typeof cloudTimer.focusCount === "number" ? cloudTimer.focusCount : 0);
        } else {
          let localData: any = {};
          try {
            const raw = localStorage.getItem("study-os-timer-v1");
            if (raw) localData = JSON.parse(raw);
          } catch {
            // Keep the timer usable if browser storage contains invalid data.
          }

          const localSessions = Array.isArray(localData.sessions) ? localData.sessions : [];
          const localFocusCount = typeof localData.focusCount === "number" ? localData.focusCount : 0;
          setSessions(localSessions);
          setFocusCount(localFocusCount);

          // Preserve the existing timer configuration and active timer state.
          if (["focus", "short_break", "long_break"].includes(localData.mode)) setMode(localData.mode);
          if (typeof localData.focusMinutes === "number") setFocusMinutes(localData.focusMinutes);
          if (typeof localData.subject === "string") setSubject(localData.subject);
          if (typeof localData.topic === "string") setTopic(localData.topic);
          if (typeof localData.startedAt === "string" || localData.startedAt === null) setStartedAt(localData.startedAt);
          if (typeof localData.endAt === "number" && localData.running) {
            setEndAt(localData.endAt);
            setRunning(true);
            setRemaining(Math.max(0, Math.ceil((localData.endAt - Date.now()) / 1000)));
          } else if (typeof localData.remaining === "number") {
            setRemaining(localData.remaining);
          }

          // Migrate the history to this signed-in user's account.
          await saveStudyData("timer", { sessions: localSessions, focusCount: localFocusCount });
        }

        if (!cancelled) setLoaded(true);
      } catch (error) {
        console.error("Could not load timer data from Supabase:", error);
        // Keep cloud saving disabled after a failed load so existing cloud data
        // cannot be overwritten by stale local data.
      }
    }

    void loadTimerData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("study-os-timer-v1", JSON.stringify({
      mode, focusMinutes, remaining, running, endAt, startedAt,
      subject, topic, sessions, focusCount
    }));
  }, [loaded, mode, focusMinutes, remaining, running, endAt, startedAt, subject, topic, sessions, focusCount]);

  // Sync saved focus and manual sessions to the signed-in user's cloud record.
  useEffect(() => {
    if (!loaded) return;

    void saveStudyData("timer", { sessions, focusCount }).catch(error => {
      console.error("Could not save timer history to Supabase:", error);
    });
  }, [loaded, sessions, focusCount]);

  function saveFocusSession(seconds: number, started: string | null, note?: string) {
    if (seconds < 1) return;
    const now = new Date();
    const session: StudySession = {
      id: Date.now(),
      subject: subject.trim() || "General",
      topic: topic.trim(),
      durationSeconds: seconds,
      startedAt: started || now.toISOString(),
      endedAt: now.toISOString(),
      kind: "focus",
      note
    };
    setSessions(current => [session, ...current]);
    onSessionSaved(seconds);
    setMessage(`Saved ${formatDuration(seconds)} of focused study${session.subject ? ` for ${session.subject}` : ""}.`);
  }

  function finishTimer() {
    if (mode === "focus") {
      saveFocusSession(focusMinutes * 60, startedAt);
      const nextFocusCount = focusCount + 1;
      setFocusCount(nextFocusCount);
      setMode(nextFocusCount % 4 === 0 ? "long_break" : "short_break");
      setRemaining(nextFocusCount % 4 === 0 ? 15 * 60 : 5 * 60);
    } else {
      setMode("focus");
      setRemaining(focusMinutes * 60);
      setMessage("Break finished. Ready for another focus session?");
    }
    setRunning(false);
    setEndAt(null);
    setStartedAt(null);
  }

  useEffect(() => {
    if (!running || endAt === null) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds <= 0) finishTimer();
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
    // Timer completion is intentionally tied to the active end timestamp.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, endAt]);

  function chooseMode(next: TimerMode) {
    if (running) return;
    setMode(next);
    setRemaining(next === "focus" ? focusMinutes * 60 : next === "short_break" ? 5 * 60 : 15 * 60);
    setMessage("");
  }

  function start() {
    if (mode === "focus" && !subject.trim()) {
      setMessage("Choose or enter a subject before starting a focus session.");
      return;
    }
    const now = Date.now();
    setStartedAt(current => current || new Date(now).toISOString());
    setEndAt(now + remaining * 1000);
    setRunning(true);
    setMessage("");
  }

  function pause() {
    if (endAt !== null) setRemaining(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
    setRunning(false);
    setEndAt(null);
  }

  function reset() {
    setRunning(false);
    setEndAt(null);
    setStartedAt(null);
    setRemaining(mode === "focus" ? focusMinutes * 60 : mode === "short_break" ? 5 * 60 : 15 * 60);
    setMessage("Timer reset. No session was saved.");
  }

  function stopAndSave() {
    if (mode !== "focus") {
      reset();
      return;
    }
    const elapsed = Math.max(0, modeSeconds - remaining);
    if (elapsed < 60) {
      setMessage("Study sessions shorter than one minute are not saved. Keep going or reset.");
      return;
    }
    saveFocusSession(elapsed, startedAt);
    setRunning(false);
    setEndAt(null);
    setStartedAt(null);
    setRemaining(focusMinutes * 60);
  }

  function addManualSession(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const mins = Number(manualMinutes);
    if (!manualSubject.trim() || !Number.isFinite(mins) || mins < 1 || mins > 1440) return;
    const end = new Date(`${manualDate}T12:00:00`);
    const start = new Date(end.getTime() - mins * 60000);
    const item: StudySession = {
      id: Date.now(),
      subject: manualSubject.trim(),
      topic: manualTopic.trim(),
      durationSeconds: mins * 60,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      kind: "manual",
      note: manualNote.trim()
    };
    setSessions(current => [item, ...current]);
    if (manualDate === getLocalDateString()) onSessionSaved(mins * 60);
    setManualOpen(false);
    setManualSubject(""); setManualTopic(""); setManualMinutes("30"); setManualNote("");
    setMessage("Manual study entry saved.");
  }

  return <div className="space-y-5">
    <section className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[17px] font-bold text-[#202b40]">Focus timer</h2><p className="mt-1 text-xs text-[#929bad]">Track focused work and planned breaks. Your saved study sessions are synced to your Supabase account.</p></div>
        <div className="rounded-xl bg-[#eef2ff] p-3 text-[#5578f6]"><Timer size={20}/></div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={() => chooseMode("focus")} disabled={running} className={`rounded-lg px-4 py-2 text-xs font-semibold ${mode === "focus" ? "bg-[#eaf0ff] text-[#5578f6]" : "bg-[#f7f8fb] text-[#77839a]"} disabled:opacity-50`}>Focus</button>
        <button onClick={() => chooseMode("short_break")} disabled={running} className={`rounded-lg px-4 py-2 text-xs font-semibold ${mode === "short_break" ? "bg-[#eafaf4] text-[#169b76]" : "bg-[#f7f8fb] text-[#77839a]"} disabled:opacity-50`}>Short break · 5m</button>
        <button onClick={() => chooseMode("long_break")} disabled={running} className={`rounded-lg px-4 py-2 text-xs font-semibold ${mode === "long_break" ? "bg-[#fff4e8] text-[#d88a32]" : "bg-[#f7f8fb] text-[#77839a]"} disabled:opacity-50`}>Long break · 15m</button>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-[11px] font-semibold text-[#66728a]">Subject
          <input list="study-timer-subjects" value={subject} onChange={e => setSubject(e.target.value)} disabled={running || mode !== "focus"} placeholder="Choose or type a subject" className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6] disabled:bg-[#f7f8fb]"/>
          <datalist id="study-timer-subjects">{subjectOptions.map(name => <option key={name} value={name}/>)}</datalist>
        </label>
        <label className="text-[11px] font-semibold text-[#66728a]">Topic (optional)
          <input value={topic} onChange={e => setTopic(e.target.value)} disabled={running || mode !== "focus"} placeholder="e.g. Python functions" className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6] disabled:bg-[#f7f8fb]"/>
        </label>
      </div>
      {mode === "focus" && <label className="mt-3 block max-w-[220px] text-[11px] font-semibold text-[#66728a]">Focus duration (minutes)
        <input type="number" min="1" max="180" value={focusMinutes} disabled={running} onChange={e => {const n = Math.max(1, Math.min(180, Number(e.target.value) || 1));setFocusMinutes(n);setRemaining(n * 60);}} className="mt-1 w-full rounded-lg border border-[#e2e7f0] bg-white px-3 py-2.5 text-xs text-[#34415a] outline-none focus:border-[#5578f6] disabled:bg-[#f7f8fb]"/>
      </label>}
      <div className="mt-6 rounded-2xl bg-[#f7f8fc] px-4 py-7 text-center">
        <div className="text-[10px] font-bold uppercase tracking-[.18em] text-[#929bad]">{mode === "focus" ? "Time to focus" : mode === "short_break" ? "Short break" : "Long break"}</div>
        <div className="mt-3 font-mono text-5xl font-semibold tracking-[.08em] text-[#202b40] sm:text-6xl">{display}</div>
        <div className="mt-2 text-[11px] text-[#929bad]">{running ? "Timer running · saved end time protects against refresh" : "Ready when you are"}</div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {!running ? <button onClick={start} className="flex items-center gap-2 rounded-lg bg-[#5578f6] px-6 py-3 text-xs font-semibold text-white hover:bg-[#4568e6]"><Play size={14} fill="currentColor"/> {remaining < modeSeconds ? "Resume" : "Start"}</button> : <button onClick={pause} className="flex items-center gap-2 rounded-lg bg-[#202b40] px-6 py-3 text-xs font-semibold text-white"><Pause size={14}/>Pause</button>}
          <button onClick={reset} className="flex items-center gap-2 rounded-lg border border-[#e2e7f0] bg-white px-4 py-3 text-xs font-semibold text-[#66728a]"><RotateCcw size={14}/>Reset</button>
          {mode === "focus" && <button onClick={stopAndSave} disabled={modeSeconds === remaining} className="flex items-center gap-2 rounded-lg border border-[#dce5ff] bg-[#eef2ff] px-4 py-3 text-xs font-semibold text-[#5578f6] disabled:opacity-40"><Save size={14}/>Stop & save</button>}
        </div>
      </div>
      {message && <p role="status" className="mt-3 rounded-lg bg-[#f5f7fb] px-3 py-2.5 text-xs text-[#52617b]">{message}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#929bad]">
        <span>Completed focus sessions: <strong className="text-[#34415a]">{focusCount}</strong> · {focusCount % 4} of 4 toward a long break</span>
        <span>Long break after every 4 focus sessions</span>
      </div>
    </section>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1fr]">
      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-bold text-[#202b40]">Study summary</h3><p className="mt-1 text-[11px] text-[#929bad]">Recorded focus and manual study time</p></div><Clock3 className="text-[#5578f6]" size={18}/></div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#f7f8fc] p-3"><div className="text-[10px] text-[#929bad]">Total recorded</div><div className="mt-1 text-xl font-bold text-[#202b40]">{formatDuration(totalFocusSeconds)}</div></div>
          <div className="rounded-xl bg-[#f7f8fc] p-3"><div className="text-[10px] text-[#929bad]">Sessions saved</div><div className="mt-1 text-xl font-bold text-[#202b40]">{sessions.length}</div></div>
        </div>
        <h4 className="mb-2 mt-5 text-[11px] font-bold text-[#52617b]">Time by subject</h4>
        {Object.keys(subjectTotals).length ? <div className="space-y-3">{Object.entries(subjectTotals).sort((a,b) => b[1]-a[1]).map(([name, seconds]) => <div key={name}><div className="mb-1 flex justify-between text-[11px]"><span className="font-medium text-[#52617b]">{name}</span><strong className="text-[#34415a]">{formatDuration(seconds)}</strong></div><div className="h-1.5 rounded-full bg-[#edf0f6]"><div className="h-1.5 rounded-full bg-[#5578f6]" style={{width:`${Math.max(3, seconds / Math.max(1, totalFocusSeconds) * 100)}%`}}/></div></div>)}</div> : <p className="rounded-lg bg-[#f7f8fc] p-4 text-xs text-[#929bad]">Your subject totals will appear here after you save a study session.</p>}
      </section>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between"><div><h3 className="text-sm font-bold text-[#202b40]">Manual time entry</h3><p className="mt-1 text-[11px] text-[#929bad]">Add study time completed outside the timer.</p></div><button onClick={() => setManualOpen(open => !open)} className="rounded-lg bg-[#eef2ff] p-2 text-[#5578f6]" aria-label="Toggle manual entry"><Plus size={16}/></button></div>
        {manualOpen ? <form onSubmit={addManualSession} className="space-y-3">
          <label className="block text-[11px] font-medium text-[#66728a]">Subject<input required value={manualSubject} onChange={e => setManualSubject(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs"/></label>
          <label className="block text-[11px] font-medium text-[#66728a]">Topic (optional)<input value={manualTopic} onChange={e => setManualTopic(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs"/></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[11px] font-medium text-[#66728a]">Minutes<input required type="number" min="1" max="1440" value={manualMinutes} onChange={e => setManualMinutes(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs"/></label>
            <label className="block text-[11px] font-medium text-[#66728a]">Date<input required type="date" value={manualDate} onChange={e => setManualDate(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs"/></label>
          </div>
          <label className="block text-[11px] font-medium text-[#66728a]">Note (optional)<input value={manualNote} onChange={e => setManualNote(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs"/></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setManualOpen(false)} className="rounded-lg px-3 py-2 text-xs text-[#66728a]">Cancel</button><button type="submit" className="rounded-lg bg-[#5578f6] px-4 py-2 text-xs font-semibold text-white">Save entry</button></div>
        </form> : <div className="rounded-xl bg-[#f7f8fc] p-4 text-xs text-[#75819a]">Use this when you studied without starting the timer. Manual entries are included in your study totals.</div>}
      </section>
    </div>

    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-bold text-[#202b40]">Session history</h3><p className="mt-1 text-[11px] text-[#929bad]">Your latest saved study records</p></div><History size={18} className="text-[#5578f6]"/></div>
      {sessions.length ? <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead><tr className="border-b border-[#edf0f5] text-[10px] uppercase tracking-wide text-[#929bad]"><th className="pb-3 font-semibold">Subject / Topic</th><th className="pb-3 font-semibold">Date</th><th className="pb-3 font-semibold">Type</th><th className="pb-3 text-right font-semibold">Duration</th></tr></thead><tbody>{sessions.slice(0, 30).map(item => <tr key={item.id} className="border-b border-[#f1f3f7] last:border-0"><td className="py-3"><div className="font-semibold text-[#34415a]">{item.subject}</div><div className="mt-0.5 text-[10px] text-[#929bad]">{item.topic || "General study"}{item.note ? ` · ${item.note}` : ""}</div></td><td className="py-3 text-[#66728a]">{new Intl.DateTimeFormat("en-IN",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(item.endedAt))}</td><td className="py-3 text-[#66728a]">{item.kind === "manual" ? "Manual" : "Focus timer"}</td><td className="py-3 text-right font-semibold text-[#34415a]">{formatDuration(item.durationSeconds)}</td></tr>)}</tbody></table></div> : <div className="rounded-xl border border-dashed border-[#dce2ed] py-10 text-center text-xs text-[#929bad]">No study sessions saved yet. Start your first focus session above.</div>}
      {sessions.length > 0 && <button onClick={() => {if (window.confirm("Clear all saved study sessions from this browser?")) {setSessions([]);setMessage("Session history cleared.");}}} className="mt-3 text-[10px] font-semibold text-rose-500 hover:text-rose-700">Clear session history</button>}
    </section>
    <p className="text-[10px] leading-4 text-[#9aa3b2]">Your saved focus sessions and manual study entries are linked to your Supabase account. A browser copy is also kept as a backup.</p>
  </div>;
}

function formatDuration(seconds: number) {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}


type StudyNote = { id: number; title: string; body: string; subject: string; topic: string; favorite: boolean; pinned: boolean; isPinned?: boolean; folder?: string; updatedAt: string; pdfAttachment?: { name: string; dataUrl: string; size: number } };

function NotesPanel({ subjects }: { subjects: StudySubject[] }) {
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [folder, setFolder] = useState("General");
  const [folders, setFolders] = useState<string[]>(["General", "Python", "DSA", "Machine Learning", "Projects", "College"]);
  const [libraryFilter, setLibraryFilter] = useState<"all" | "favorites" | "bookmarks" | "folder">("all");
  const [activeFolder, setActiveFolder] = useState("General");
  const [message, setMessage] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [focusMode, setFocusMode] = useState(true);
  const [lastSaved, setLastSaved] = useState<string>("");
  const editorRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const pdfImportRef = useRef<HTMLInputElement>(null);
  const autosaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [cloudReady, setCloudReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadNotesForAccount() {
      try {
        // Load this signed-in user's notes first; never show another account's cloud notes.
        const cloudNotes = await loadStudyData<{ notes: StudyNote[]; folders: string[] }>("notes");
        if (cancelled) return;

        if (cloudNotes && Array.isArray(cloudNotes.notes)) {
          setNotes(cloudNotes.notes);
          if (Array.isArray(cloudNotes.folders)) {
            setFolders(Array.from(new Set(["General", ...cloudNotes.folders.filter((x: unknown) => typeof x === "string" && x.trim())])));
          }
        } else {
          // First-time migration: preserve notes already saved in this browser.
          let localNotes: StudyNote[] = [];
          let localFolders = ["General", "Python", "DSA", "Machine Learning", "Projects", "College"];
          try {
            const raw = localStorage.getItem("study-os-notes-v1");
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) localNotes = parsed;
            }
            const savedFolders = localStorage.getItem("study-os-note-folders-v1");
            if (savedFolders) {
              const parsedFolders = JSON.parse(savedFolders);
              if (Array.isArray(parsedFolders)) {
                localFolders = Array.from(new Set(["General", ...parsedFolders.filter((x: unknown) => typeof x === "string" && x.trim())]));
              }
            }
          } catch {
            // Ignore malformed browser backup; the account can start with an empty notes library.
          }

          setNotes(localNotes);
          setFolders(localFolders);
          await saveStudyData("notes", { notes: localNotes, folders: localFolders });
        }

        if (!cancelled) setCloudReady(true);
      } catch (error) {
        console.error("Could not load notes from Supabase:", error);
        if (!cancelled) setMessage("Could not load your cloud notes. Please refresh before editing so your notes stay safe.");
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    void loadNotesForAccount();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep a browser backup after the account's cloud data has loaded successfully.
  useEffect(() => {
    if (!loaded || !cloudReady) return;
    try {
      localStorage.setItem("study-os-notes-v1", JSON.stringify(notes));
      localStorage.setItem("study-os-note-folders-v1", JSON.stringify(folders));
    } catch {
      setMessage("Browser storage is full. Export your notes backup and remove large PDF attachments before importing more PDFs.");
    }
  }, [notes, folders, loaded, cloudReady]);

  // Sync note content, folders, favorites, bookmarks and PDF attachments to this account.
  useEffect(() => {
    if (!loaded || !cloudReady) return;
    const timeout = setTimeout(() => {
      void saveStudyData("notes", { notes, folders }).catch(error => {
        console.error("Could not sync notes to Supabase:", error);
        setMessage("Cloud sync failed. Your browser backup is still available; please retry before signing out.");
      });
    }, 700);
    return () => clearTimeout(timeout);
  }, [notes, folders, loaded, cloudReady]);

  const current = notes.find(n => n.id === selectedId);
  const visible = notes.filter(n => {
    const filterMatch = libraryFilter === "all" || (libraryFilter === "favorites" ? n.favorite : libraryFilter === "bookmarks" ? n.pinned : (n.folder || "General") === activeFolder);
    return filterMatch && `${n.title} ${n.body.replace(/<[^>]*>/g, " ")} ${n.subject} ${n.topic} ${n.folder || "General"}`.toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a,b) => Number(!!b.isPinned)-Number(!!a.isPinned) || Number(!!b.pinned)-Number(!!a.pinned) || Number(!!b.favorite)-Number(!!a.favorite) || new Date(b.updatedAt).getTime()-new Date(a.updatedAt).getTime());

  function plainText(html: string) { if (typeof document === "undefined") return html.replace(/<[^>]*>/g, " "); const el = document.createElement("div"); el.innerHTML = html; return el.textContent || ""; }
  function safeHtml(html: string) {
    if (typeof window === "undefined") return html;
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script,iframe,object,embed,style").forEach(el => el.remove());
    doc.body.querySelectorAll("*").forEach(el => {
      [...el.attributes].forEach(attr => {
        if (attr.name.toLowerCase().startsWith("on")) el.removeAttribute(attr.name);
        if ((attr.name === "href" || attr.name === "src") && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
      });
      if (el.tagName === "A") { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer"); }
    });
    return doc.body.innerHTML;
  }
  function startNew() {
    // Preserve any draft before switching to a fresh note.
    const draftBody = editorRef.current && !preview ? editorRef.current.innerHTML : body;
    if (title.trim() || draftBody.trim()) persistNote(false);
    setSelectedId(null); setTitle(""); setBody(""); setSubject(""); setTopic(""); setFolder("General"); setMessage(""); setPreview(false); setLastSaved("");
    if (editorRef.current) editorRef.current.innerHTML = "";
    setLibraryOpen(false);
  }
  function openNote(note: StudyNote) { setSelectedId(note.id); setTitle(note.title); setBody(note.body); setSubject(note.subject); setTopic(note.topic); setFolder(note.folder || "General"); setMessage(""); setPreview(false); if (editorRef.current) editorRef.current.innerHTML = safeHtml(note.body || ""); setLibraryOpen(false); }
  function persistNote(showMessage = false) {
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    const latestBody = editorRef.current && !preview ? editorRef.current.innerHTML : body;
    const firstLine = plainText(latestBody).split(/\r?\n/).map(x => x.trim()).find(Boolean) || "";
    const noteTitle = title.trim() || firstLine.slice(0, 60) || "Untitled note";
    if (!latestBody.trim() && !title.trim()) { if (showMessage) setMessage("Write something or enter a title before saving."); return; }
    const now = new Date().toISOString();
    setTitle(noteTitle);
    setBody(latestBody);
    if (selectedId !== null) {
      setNotes(prev => prev.map(n => n.id === selectedId ? { ...n, title: noteTitle, body: latestBody, subject, topic, folder, updatedAt: now } : n));
    } else {
      const id = Date.now();
      setNotes(prev => [{ id, title: noteTitle, body: latestBody, subject, topic, folder, favorite: false, pinned: false, updatedAt: now }, ...prev]);
      setSelectedId(id);
    }
    setLastSaved(now);
    if (showMessage) setMessage("Note saved. Syncing to your Supabase account...");
  }
  useEffect(() => {
    if (!loaded || !cloudReady || (!title.trim() && !body.trim())) return;
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    autosaveRef.current = setTimeout(() => persistNote(false), 900);
    return () => { if (autosaveRef.current) clearTimeout(autosaveRef.current); };
  // Autosave after the user pauses typing or changes note metadata.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, body, subject, topic, folder, loaded]);
  function formatText(command: string, value?: string) { editorRef.current?.focus(); document.execCommand(command, false, value); if (editorRef.current) setBody(editorRef.current.innerHTML); }
  function toggleHeading() {
    const editor = editorRef.current; if (!editor) return; editor.focus();
    const selection = window.getSelection(); const node = selection?.anchorNode; const element = node instanceof Element ? node : node?.parentElement;
    document.execCommand("formatBlock", false, element?.closest("h2") ? "P" : "H2"); setBody(editor.innerHTML);
  }
  function addLink() {
    const url = window.prompt("Paste the full URL (include https://)");
    if (!url) return;
    let parsed: URL; try { parsed = new URL(url.trim()); } catch { setMessage("Please enter a valid URL starting with https://"); return; }
    if (!["http:", "https:"].includes(parsed.protocol)) { setMessage("Only http and https links are supported."); return; }
    editorRef.current?.focus();
    const selection = window.getSelection()?.toString().trim();
    document.execCommand("createLink", false, parsed.href);
    if (!selection) document.execCommand("insertHTML", false, `<a href="${parsed.href}" target="_blank" rel="noopener noreferrer">${parsed.href}</a>`);
    if (editorRef.current) setBody(editorRef.current.innerHTML);
  }
  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const text = e.clipboardData.getData("text/plain");
    if (/^https?:\/\/\S+$/i.test(text.trim())) {
      e.preventDefault(); const url = text.trim().replace(/[&<>\"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch] || ch));
      document.execCommand("insertHTML", false, `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
      if (editorRef.current) setBody(editorRef.current.innerHTML);
    }
  }
  function removeNote(id: number) { if (!window.confirm("Delete this note permanently from this browser?")) return; setNotes(prev => prev.filter(n => n.id !== id)); if (selectedId === id) startNew(); }
  function toggleFlag(id: number, key: "favorite" | "pinned" | "isPinned") { setNotes(prev => prev.map(n => n.id === id ? { ...n, [key]: !n[key], updatedAt: new Date().toISOString() } : n)); }
  function addFolder() { const name = window.prompt("New folder name"); if (!name?.trim()) return; const clean = name.trim().slice(0,40); setFolders(prev => Array.from(new Set([...prev, clean]))); setFolder(clean); setActiveFolder(clean); setLibraryFilter("folder"); }
  function downloadFile(name: string, content: string, type: string) { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); }
  function exportAll() { const payload = { app: "My Study OS", type: "notes-backup", version: 1, exportedAt: new Date().toISOString(), folders, notes }; downloadFile(`my-study-os-notes-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(payload, null, 2), "application/json"); setMessage("All notes exported as a JSON backup."); }
  function exportCurrentMarkdown() {
    if (!current) { setMessage("Save or select a note before exporting it."); return; }
    const html = safeHtml(body || current.body); const holder = document.createElement("div"); holder.innerHTML = html;
    const markdown = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
      if (!(node instanceof HTMLElement)) return "";
      const inner = [...node.childNodes].map(markdown).join("");
      if (node.tagName === "H2") return `## ${inner}\n\n`;
      if (node.tagName === "B" || node.tagName === "STRONG") return `**${inner}**`;
      if (node.tagName === "I" || node.tagName === "EM") return `*${inner}*`;
      if (node.tagName === "A") return `[${inner}](${node.getAttribute("href") || ""})`;
      if (node.tagName === "LI") return `- ${inner}\n`;
      if (node.tagName === "P" || node.tagName === "DIV") return `${inner}\n\n`;
      return inner;
    };
    const text = [...holder.childNodes].map(markdown).join("").trim();
    downloadFile(`${(title || current.title).replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\s+/g,"-") || "note"}.md`, `# ${title || current.title}\n\n${text}\n`, "text/markdown;charset=utf-8");
  }
  function htmlToPrintable(html: string) {
    const holder = document.createElement("div");
    holder.innerHTML = safeHtml(html || "");
    return holder.innerHTML;
  }
  function printNotesAsPdf(items: StudyNote[], filename: string) {
    if (!items.length) { setMessage("There are no notes to export."); return; }
    const printWindow = window.open("", "_blank");
    if (!printWindow) { setMessage("Allow pop-ups for My Study OS to export PDFs."); return; }
    const pages = items.map(note => `<section class="note"><h1>${escapeHtml(note.title)}</h1><div class="meta">${escapeHtml(note.subject || "No subject")} · ${escapeHtml(note.topic || "No topic")} · ${new Date(note.updatedAt).toLocaleDateString()}</div><article>${htmlToPrintable(note.body)}</article></section>`).join("");
    printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(filename)}</title><style>
      @page{size:A4;margin:20mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#243047;font-size:11pt;line-height:1.65}
      h1{font-size:22pt;line-height:1.2;margin:0 0 8px}.meta{font-size:9pt;color:#68758b;border-bottom:1px solid #dfe5ee;padding-bottom:12px;margin-bottom:20px}
      .note{page-break-after:always}.note:last-child{page-break-after:auto}article h2{font-size:16pt;margin:18px 0 8px}article p{margin:8px 0}article ul{padding-left:24px}article a{color:#2458c6;text-decoration:underline;overflow-wrap:anywhere}
      @media print{a{color:#2458c6}}
    </style></head><body>${pages}<script>window.onload=()=>{window.focus();window.print();};<\/script></body></html>`);
    printWindow.document.close();
    setMessage("PDF print view opened. Choose Save as PDF in the print destination.");
  }
  function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch] || ch));
  }
  function exportCurrentPdf() {
    const note = current || (title.trim() ? { id: Date.now(), title, body, subject, topic, folder, favorite:false, pinned:false, updatedAt:new Date().toISOString() } as StudyNote : null);
    if (!note) { setMessage("Create or select a note before exporting PDF."); return; }
    printNotesAsPdf([{...note, title:title || note.title, body:body || note.body}], `${note.title}.pdf`);
  }
  function exportAllPdf() { printNotesAsPdf(notes, "My Study OS - All Notes.pdf"); }
  async function importPdf(file?: File) {
    if (!file) return;
    try {
      if (file.size > 3 * 1024 * 1024) throw new Error("PDF is larger than 3 MB. Please use a smaller PDF.");
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false }).promise;
      const pageTexts: string[] = [];
      for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
        const page = await pdf.getPage(pageNo);
        const content = await page.getTextContent();
        const line = content.items.map((item: any) => "str" in item ? item.str : "").join(" ").replace(/\s+/g, " ").trim();
        pageTexts.push(line ? `<p>${escapeHtml(line)}</p>` : "<p>[This page has no extractable text. It may contain scanned images.]</p>");
      }
      const extracted = pageTexts.join("");
      const noteTitle = file.name.replace(/\.pdf$/i, "");
      const bytes = new Uint8Array(buffer);
      let binary = ""; bytes.forEach(byte => binary += String.fromCharCode(byte));
      const dataUrl = `data:application/pdf;base64,${btoa(binary)}`;
      const id = Date.now();
      const newNote: StudyNote = { id, title: noteTitle, body: extracted, subject, topic, folder, favorite:false, pinned:false, updatedAt:new Date().toISOString(), pdfAttachment:{ name:file.name, dataUrl, size:file.size } };
      setNotes(prev => [newNote, ...prev]); setSelectedId(id); setTitle(noteTitle); setBody(extracted); setMessage(`Imported PDF. Editable text was extracted and the original PDF is attached. ${pdf.numPages} page(s) processed.`);
      setPreview(false);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setMessage(`PDF import failed: ${detail}. Check that pdfjs-dist is installed (npm install pdfjs-dist), then restart the dev server.`);
    }
    if (pdfImportRef.current) pdfImportRef.current.value = "";
  }
  function downloadOriginalPdf(note: StudyNote) {
    if (!note.pdfAttachment) return;
    const a = document.createElement("a"); a.href = note.pdfAttachment.dataUrl; a.download = note.pdfAttachment.name; a.click();
  }
  async function importNotes(file?: File) {
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith(".md")) {
        const match = text.match(/^#\s+(.+)$/m); const importedTitle = match?.[1]?.trim() || file.name.replace(/\.md$/i, "");
        const content = text.replace(/^#\s+.+\n*/, "").trim().split("\n").map(line => line.startsWith("## ") ? `<h2>${line.slice(3)}</h2>` : line.startsWith("- ") ? `<div>• ${line.slice(2)}</div>` : `<p>${line}</p>`).join("");
        const id = Date.now(); setNotes(prev => [{ id, title: importedTitle, body: content, subject: "", topic: "", folder: "General", favorite: false, pinned: false, updatedAt: new Date().toISOString() }, ...prev]);
        setSelectedId(id); setTitle(importedTitle); setBody(content); setSubject(""); setTopic(""); setFolder("General"); setMessage("Markdown note imported.");
      } else {
        const data = JSON.parse(text); const imported = Array.isArray(data) ? data : data.notes;
        if (!Array.isArray(imported)) throw new Error("Invalid backup format");
        const clean = imported.filter((n: any) => n && typeof n.title === "string").map((n: any, i: number) => ({
          id: Date.now() + i, title: n.title, body: typeof n.body === "string" ? n.body : "", subject: n.subject || "", topic: n.topic || "", folder: n.folder || "General", favorite: !!n.favorite, pinned: !!n.pinned, isPinned: !!n.isPinned, updatedAt: n.updatedAt || new Date().toISOString(), pdfAttachment: n.pdfAttachment && typeof n.pdfAttachment.dataUrl === "string" ? n.pdfAttachment : undefined
        } as StudyNote));
        if (data.folders && Array.isArray(data.folders)) setFolders(prev => Array.from(new Set([...prev, ...data.folders.filter((x: unknown) => typeof x === "string")])));
        setNotes(prev => [...clean, ...prev]); setMessage(`Imported ${clean.length} note(s). Existing notes were kept; imported notes were added.`);
      }
    } catch { setMessage("Could not import this file. Choose a valid My Study OS JSON backup or Markdown file."); }
    if (importRef.current) importRef.current.value = "";
  }
  const wordCount = plainText(body).trim() ? plainText(body).trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return <div className="fixed left-0 right-0 top-[88px] bottom-0 z-10 flex flex-col bg-[#f7f8fc] text-[#202b40] lg:left-[250px]">
    <header className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-b border-[#e6eaf1] bg-white px-4 py-3 sm:px-7">
      <div className="flex items-center gap-3"><button onClick={() => setLibraryOpen(v => !v)} className="rounded-lg border border-[#e5eaf2] p-2 text-[#52617a] hover:bg-slate-50" title="Open notes library"><Folder size={17}/></button><div><div className="text-[10px] text-[#929bad]">My Study OS / My Notes</div><div className="text-sm font-bold">{selectedId === null ? "New note" : "Note editor"}</div></div><button onClick={startNew} className="flex items-center gap-1.5 rounded-lg border border-[#5578f6] bg-[#eef2ff] px-3 py-2 text-xs font-semibold text-[#4265df] hover:bg-[#e4eaff]" title="Create a new note"><Plus size={14}/>New note</button></div>
      <div className="flex flex-wrap items-center gap-2"><input ref={importRef} type="file" accept=".json,.md" className="hidden" onChange={e=>importNotes(e.target.files?.[0])}/><input ref={pdfImportRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={e=>importPdf(e.target.files?.[0])}/><button onClick={()=>pdfImportRef.current?.click()} className="flex items-center gap-1.5 rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a]"><FileDown size={14}/>Import PDF</button><button onClick={()=>importRef.current?.click()} className="flex items-center gap-1.5 rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a]"><Upload size={14}/>Import</button><button onClick={exportAll} className="flex items-center gap-1.5 rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a]"><Download size={14}/>Export all</button><button onClick={exportCurrentMarkdown} disabled={!current} className="flex items-center gap-1.5 rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a] disabled:opacity-40"><FileText size={14}/>Export .md</button><button onClick={exportCurrentPdf} disabled={!current && !title.trim()} className="flex items-center gap-1.5 rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a] disabled:opacity-40"><FileDown size={14}/>PDF</button><button onClick={exportAllPdf} disabled={!notes.length} className="flex items-center gap-1.5 rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a] disabled:opacity-40"><FileDown size={14}/>All PDF</button><button onClick={()=>setFocusMode(v=>!v)} className="rounded-lg border border-[#e5eaf2] p-2 text-[#52617a]" title="Toggle distraction-free layout">{focusMode?<Minimize2 size={15}/>:<Maximize2 size={15}/>}</button><button onClick={()=>persistNote(true)} className="flex items-center gap-1.5 rounded-lg bg-[#5578f6] px-4 py-2 text-xs font-semibold text-white"><Save size={14}/>Save note</button></div>
    </header>
    <div className="relative flex min-h-0 flex-1">
      {libraryOpen && <><button aria-label="Close notes library" onClick={()=>setLibraryOpen(false)} className="absolute inset-0 z-20 bg-slate-900/20"/><aside className="absolute inset-y-0 left-0 z-30 flex w-[min(360px,90vw)] flex-col border-r border-[#e6eaf1] bg-white shadow-xl"><div className="flex items-center justify-between border-b border-[#edf0f5] p-4"><div><h2 className="text-sm font-bold">Notes library</h2><p className="text-[11px] text-[#929bad]">{notes.length} saved notes</p></div><button onClick={()=>setLibraryOpen(false)} className="rounded-lg p-2 text-[#8290a5]"><X size={16}/></button></div><div className="p-3"><div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa3b2]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles and note content..." className="w-full rounded-lg border border-[#e5eaf2] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#5578f6]"/></div><div className="mt-3 grid grid-cols-3 gap-1"><button onClick={()=>setLibraryFilter("all")} className={`rounded-md py-2 text-[10px] font-semibold ${libraryFilter==="all"?"bg-[#eef2ff] text-[#5578f6]":"text-[#8290a5]"}`}>All</button><button onClick={()=>setLibraryFilter("favorites")} className={`rounded-md py-2 text-[10px] font-semibold ${libraryFilter==="favorites"?"bg-amber-50 text-amber-600":"text-[#8290a5]"}`}>Favorites</button><button onClick={()=>setLibraryFilter("bookmarks")} className={`rounded-md py-2 text-[10px] font-semibold ${libraryFilter==="bookmarks"?"bg-blue-50 text-blue-600":"text-[#8290a5]"}`}>Bookmarks</button></div><div className="mt-3 flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-wide text-[#929bad]">Folders</span><button onClick={addFolder} className="flex items-center gap-1 text-[10px] font-semibold text-[#5578f6]"><Plus size={12}/>New folder</button></div><div className="mt-2 flex flex-wrap gap-1.5">{folders.map(f=><button key={f} onClick={()=>{setLibraryFilter("folder");setActiveFolder(f);}} className={`rounded-md px-2 py-1.5 text-[10px] ${libraryFilter==="folder"&&activeFolder===f?"bg-[#eef2ff] text-[#5578f6]":"bg-[#f5f7fb] text-[#66728a]"}`}>{f}</button>)}</div></div><div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-4">{visible.map(n=><button key={n.id} onClick={()=>openNote(n)} className={`w-full rounded-xl border p-3 text-left ${selectedId===n.id?"border-[#9bb0ff] bg-[#f5f7ff]":"border-[#edf0f5] hover:bg-[#fafbfe]"}`}><div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold">{n.title}</span><span className="flex gap-1 text-amber-500">{n.isPinned&&<Pin size={12} fill="currentColor"/>}{n.pinned&&<Bookmark size={12} fill="currentColor"/>}{n.favorite&&<Star size={12} fill="currentColor"/>}</span></div><p className="mt-1 line-clamp-2 text-[11px] text-[#929bad]">{plainText(n.body)||"No content yet"}</p><p className="mt-2 text-[10px] text-[#a0a8b6]">{n.folder||"General"} · {new Date(n.updatedAt).toLocaleDateString()}</p></button>)}{visible.length===0&&<p className="py-8 text-center text-xs text-[#929bad]">No matching notes.</p>}</div></aside></>}
      <main className={`min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7 ${focusMode?"":""}`}>
        <div className={`mx-auto w-full ${focusMode?"max-w-[1100px]":"max-w-[1500px]"}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0 flex-1"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Untitled note" className="w-full border-0 bg-transparent p-0 text-2xl font-bold tracking-tight text-[#202b40] outline-none placeholder:text-[#b3bdcc] sm:text-3xl"/><div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#929bad]"><span>{lastSaved?`Saved ${new Date(lastSaved).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`:"Changes save automatically"}</span><span>·</span><span>{wordCount} words</span><span>·</span><span>{readMinutes} min read</span></div></div>{current&&<div className="flex items-center gap-1.5"><button title={current.isPinned?"Unpin":"Pin"} onClick={()=>toggleFlag(current.id,"isPinned")} className={`rounded-lg border p-2 ${current.isPinned?"border-violet-200 bg-violet-50 text-violet-600":"border-[#e5eaf2] text-[#8290a5]"}`}><Pin size={15} fill={current.isPinned?"currentColor":"none"}/></button><button title={current.pinned?"Remove bookmark":"Bookmark"} onClick={()=>toggleFlag(current.id,"pinned")} className={`rounded-lg border p-2 ${current.pinned?"border-blue-200 bg-blue-50 text-blue-600":"border-[#e5eaf2] text-[#8290a5]"}`}><Bookmark size={15} fill={current.pinned?"currentColor":"none"}/></button><button title={current.favorite?"Remove favorite":"Favorite"} onClick={()=>toggleFlag(current.id,"favorite")} className={`rounded-lg border p-2 ${current.favorite?"border-amber-200 bg-amber-50 text-amber-600":"border-[#e5eaf2] text-[#8290a5]"}`}><Star size={15} fill={current.favorite?"currentColor":"none"}/></button><button title="Delete note" onClick={()=>removeNote(current.id)} className="rounded-lg border border-rose-100 p-2 text-rose-500"><Trash2 size={15}/></button></div>}</div>
          <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3"><select value={subject} onChange={e=>{setSubject(e.target.value);setTopic("");}} className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2.5 text-xs"><option value="">No subject</option>{subjects.map(s=><option key={s.id} value={s.name}>{s.name}</option>)}</select><input list="note-topic-options-full" value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Topic (optional)" className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2.5 text-xs"/><datalist id="note-topic-options-full">{subjects.filter(s=>!subject||s.name===subject).flatMap(s=>s.topics.map(t=><option key={t.id} value={t.title}/>))}</datalist><select value={folder} onChange={e=>setFolder(e.target.value)} className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2.5 text-xs">{folders.map(f=><option key={f} value={f}>{f} folder</option>)}</select></div>
          <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#e8ecf3] bg-white/95 p-2 shadow-sm backdrop-blur"><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>formatText("bold")} className="rounded-md border border-[#e5eaf2] px-3 py-2 text-xs font-bold">B</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>formatText("italic")} className="rounded-md border border-[#e5eaf2] px-3 py-2 text-xs italic">I</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={toggleHeading} className="rounded-md border border-[#e5eaf2] px-3 py-2 text-xs">Heading</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>formatText("insertUnorderedList")} className="rounded-md border border-[#e5eaf2] px-3 py-2 text-xs">• List</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={addLink} className="flex items-center gap-1 rounded-md border border-[#e5eaf2] px-3 py-2 text-xs"><Link2 size={13}/>Link</button><div className="ml-auto flex items-center gap-1"><button onClick={()=>setPreview(false)} className={`flex items-center gap-1 rounded-md px-3 py-2 text-xs ${!preview?"bg-[#eef2ff] font-semibold text-[#5578f6]":"text-[#8290a5]"}`}><Edit3 size={13}/>Edit</button><button onClick={()=>setPreview(true)} className={`flex items-center gap-1 rounded-md px-3 py-2 text-xs ${preview?"bg-[#eef2ff] font-semibold text-[#5578f6]":"text-[#8290a5]"}`}><Eye size={13}/>Preview</button></div></div>
          {preview ? <article className="min-h-[65vh] rounded-2xl border border-[#e5eaf2] bg-white px-6 py-7 text-[15px] leading-8 text-[#34415a] shadow-sm sm:px-10 sm:py-10 [&_h2]:my-5 [&_h2]:text-2xl [&_h2]:font-bold [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-7 [&_ol]:list-decimal [&_ol]:pl-7 [&_a]:text-blue-600 [&_a]:underline [&_a]:underline-offset-2" dangerouslySetInnerHTML={{__html:safeHtml(body)}}/> : <div ref={editorRef} contentEditable suppressContentEditableWarning onInput={e=>setBody(e.currentTarget.innerHTML)} onPaste={handlePaste} onClick={e=>{const anchor=(e.target as HTMLElement).closest("a"); if(anchor instanceof HTMLAnchorElement){e.preventDefault(); window.open(anchor.href,"_blank","noopener,noreferrer");}}} className="min-h-[65vh] w-full rounded-2xl border border-[#e5eaf2] bg-white px-6 py-7 text-[15px] leading-8 text-[#34415a] shadow-sm outline-none focus:border-[#b8c7ff] sm:px-10 sm:py-10 [&_h2]:my-5 [&_h2]:text-2xl [&_h2]:font-bold [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-7 [&_ol]:list-decimal [&_ol]:pl-7 [&_li]:my-1 [&_a]:text-blue-600 [&_a]:underline [&_a]:underline-offset-2" data-placeholder="Start writing your notes here..."/>}
          {current?.pdfAttachment && <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#dce5f5] bg-white px-4 py-3 text-xs"><span className="flex min-w-0 items-center gap-2 truncate text-[#52617a]"><FileDown size={15}/>Original PDF attached: {current.pdfAttachment.name}</span><button onClick={()=>downloadOriginalPdf(current)} className="shrink-0 rounded-lg bg-[#eef2ff] px-3 py-2 font-semibold text-[#5578f6]">Download original</button></div>}\n          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#929bad]"><span>{wordCount} words · {plainText(body).length} characters · Approx. {readMinutes} min reading time</span><span>{message || (cloudReady ? "Your note is saved automatically to your Supabase account." : "Loading your account notes...")}</span></div>
        </div>
      </main>
    </div>
  </div>;
}

type SheetData = { name: string; rows: (string | number | boolean)[][] };
function ExcelManagementPanel() {
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [activeSheet, setActiveSheet] = useState("");
  const [fileName, setFileName] = useState("Untitled workbook");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const current = sheets.find(sheet => sheet.name === activeSheet) || sheets[0];

  
  useEffect(() => {
    let cancelled = false;

    async function loadWorkbook() {
      try {
        // First, check Supabase for this user's workbook.
        const cloudWorkbook = await loadStudyData<{
          sheets: SheetData[];
          activeSheet: string;
          fileName: string;
        }>("excel");

        if (cancelled) return;

        if (
          cloudWorkbook &&
          Array.isArray(cloudWorkbook.sheets)
        ) {
          setSheets(cloudWorkbook.sheets);
          setActiveSheet(
            cloudWorkbook.activeSheet ||
              cloudWorkbook.sheets[0]?.name ||
              ""
          );
          setFileName(
            cloudWorkbook.fileName || "Saved workbook"
          );
        } else {
          // No cloud workbook exists. Recover the old browser copy.
          const raw = localStorage.getItem("study-os-excel-v1");

          if (raw) {
            const saved = JSON.parse(raw);

            if (
              Array.isArray(saved.sheets) &&
              saved.sheets.length > 0
            ) {
              setSheets(saved.sheets);
              setActiveSheet(
                saved.activeSheet || saved.sheets[0].name
              );
              setFileName(
                saved.fileName || "Saved workbook"
              );

              // Migrate the existing workbook to Supabase.
              await saveStudyData("excel", saved);
            }
          }
        }

        if (!cancelled) {
          setLoaded(true);
          setMessage(
            "Workbook loaded from your Supabase account."
          );
        }
      } catch (error) {
        console.error("Could not load Excel workbook:", error);

        if (!cancelled) {
          setMessage(
            "Could not load your cloud workbook. Please refresh and try again."
          );
        }
      }
    }

    void loadWorkbook();

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the existing browser copy as a backup.
  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(
      "study-os-excel-v1",
      JSON.stringify({ sheets, activeSheet, fileName })
    );
  }, [sheets, activeSheet, fileName, loaded]);

  // Save workbook changes to the signed-in user's Supabase account.
  useEffect(() => {
    if (!loaded) return;

    const workbook = { sheets, activeSheet, fileName };

    void saveStudyData("excel", workbook).catch(error => {
      console.error("Could not save Excel workbook:", error);
      setMessage(
        "Cloud save failed. Your browser backup is still available."
      );
    });
  }, [sheets, activeSheet, fileName, loaded]);

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const imported: SheetData[] = workbook.SheetNames.map((name, index) => ({
        name: name || `Sheet${index + 1}`,
        rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: "", raw: false }) as (string | number | boolean)[][]
      }));
      if (!imported.length) throw new Error("The workbook contains no worksheets.");
      // Replace the current workbook atomically only after the file has parsed successfully.
      setSheets(imported);
      setActiveSheet(imported[0].name);
      setFileName(file.name);
      setSearch("");
      setMessage(`Successfully imported ${file.name}. ${imported.length} worksheet${imported.length === 1 ? "" : "s"} found: ${imported.map(sheet => sheet.name).join(", ")}. Use the sheet tabs or selector to switch.`);
    } catch {
      setMessage("Could not read this file. Please choose a valid .xlsx, .xls, or .csv file.");
    }
    if (fileRef.current) fileRef.current.value = "";
  }
  function createWorkbook() {
    const fresh = [{ name: "Sheet1", rows: [["Column A", "Column B", "Column C"], ["", "", ""], ["", "", ""]] }];
    setSheets(fresh); setActiveSheet("Sheet1"); setFileName("Untitled workbook.xlsx"); setSearch(""); setMessage("Blank workbook created.");
  }
  function updateCell(rowIndex: number, colIndex: number, value: string) {
    setSheets(prev => prev.map(sheet => sheet.name !== current?.name ? sheet : {
      ...sheet, rows: sheet.rows.map((row, ri) => { if (ri !== rowIndex) return row; const next = [...row]; while (next.length <= colIndex) next.push(""); next[colIndex] = value; return next; })
    }));
  }
  function addRow() {
    if (!current) return;
    const width = Math.max(3, ...current.rows.map(row => row.length));
    setSheets(prev => prev.map(sheet => sheet.name !== current.name ? sheet : { ...sheet, rows: [...sheet.rows, Array(width).fill("")] }));
  }
  function addColumn() {
    if (!current) return;
    setSheets(prev => prev.map(sheet => sheet.name !== current.name ? sheet : { ...sheet, rows: sheet.rows.map(row => [...row, ""]) }));
  }
  function exportWorkbook() {
    if (!sheets.length) return;
    const workbook = XLSX.utils.book_new();
    sheets.forEach(sheet => XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(sheet.rows), sheet.name.slice(0, 31)));
    const outName = (fileName.replace(/\.(xlsx|xls|csv)$/i, "") || "my-study-os-workbook") + ".xlsx";
    XLSX.writeFile(workbook, outName);
    setMessage(`Exported ${outName}.`);
  }
  const rows = current?.rows || [];
  const maxCols = Math.max(1, ...rows.map(row => row.length));
  const filteredRows = rows.map((row, index) => ({ row, index })).filter(({ row, index }) => !search.trim() || row.join(" ").toLowerCase().includes(search.toLowerCase()) || String(index + 1) === search.trim());

  return <div className="space-y-5">
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="card p-4"><div className="flex items-center gap-2 text-[#5578f6]"><FileSpreadsheet size={18}/><span className="text-xs font-semibold text-[#66728a]">Workbook</span></div><p className="mt-2 truncate text-sm font-bold text-[#26334b]">{fileName}</p><p className="mt-1 text-[10px] text-[#929bad]">{sheets.length} sheet{sheets.length === 1 ? "" : "s"} · Saved in this browser</p></div>
      <div className="card p-4"><div className="text-xs font-semibold text-[#66728a]">Rows in current sheet</div><p className="mt-2 text-2xl font-bold text-[#26334b]">{rows.length}</p><p className="mt-1 text-[10px] text-[#929bad]">Including the header row, if present</p></div>
      <div className="card p-4"><div className="text-xs font-semibold text-[#66728a]">Columns in current sheet</div><p className="mt-2 text-2xl font-bold text-[#26334b]">{rows.length ? maxCols : 0}</p><p className="mt-1 text-[10px] text-[#929bad]">Editable cells</p></div>
    </section>
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-[16px] font-bold text-[#202b40]">Excel Management</h2><p className="mt-1 text-xs text-[#929bad]">Import, view, edit and export your spreadsheets</p></div><div className="flex flex-wrap gap-2"><input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e=>importFile(e.target.files?.[0])}/><button onClick={()=>fileRef.current?.click()} className="flex items-center gap-2 rounded-lg border border-[#e4e9f2] px-3 py-2 text-xs font-semibold text-[#52617a] hover:bg-slate-50"><Upload size={14}/>Import file</button><button onClick={createWorkbook} className="flex items-center gap-2 rounded-lg border border-[#e4e9f2] px-3 py-2 text-xs font-semibold text-[#52617a] hover:bg-slate-50"><Plus size={14}/>New workbook</button><button disabled={!sheets.length} onClick={exportWorkbook} className="flex items-center gap-2 rounded-lg bg-[#5578f6] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"><Download size={14}/>Export .xlsx</button></div></div>
      {sheets.length > 0 ? <>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {sheets.map((sheet, sheetIndex) => <button type="button" key={`${sheet.name}-${sheetIndex}`} aria-pressed={current?.name === sheet.name} onClick={() => { setActiveSheet(sheet.name); setSearch(""); }} className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${current?.name === sheet.name ? "border-[#cbd5ff] bg-[#eef2ff] text-[#5578f6]" : "border-[#e7ebf3] bg-white text-[#77839a] hover:bg-[#f7f8fb]"}`}>{sheet.name}</button>)}
          <label className="ml-auto flex items-center gap-2 text-[10px] text-[#929bad]">Go to sheet<select aria-label="Choose worksheet" value={current?.name || ""} onChange={e => { setActiveSheet(e.target.value); setSearch(""); }} className="max-w-[180px] rounded-lg border border-[#e5eaf2] bg-white px-2 py-2 text-xs text-[#52617a] outline-none focus:border-[#5578f6]">{sheets.map((sheet, sheetIndex) => <option key={`${sheet.name}-option-${sheetIndex}`} value={sheet.name}>{sheet.name}</option>)}</select></label>
          <span className="text-[10px] text-[#929bad]">Changes save automatically in this browser</span>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2"><div className="relative min-w-[210px] flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa3b2]"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search cell contents or row number..." className="w-full rounded-lg border border-[#e5eaf2] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#5578f6]"/></div><button onClick={addRow} className="rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a]">+ Add row</button><button onClick={addColumn} className="rounded-lg border border-[#e5eaf2] px-3 py-2 text-xs font-semibold text-[#52617a]">+ Add column</button></div>
        <div className="max-h-[540px] overflow-auto rounded-xl border border-[#e6eaf1]"><table className="min-w-full border-collapse text-left text-xs"><thead className="sticky top-0 z-10 bg-[#f4f6fb]"><tr><th className="w-12 border-b border-r border-[#e6eaf1] px-3 py-2 text-center text-[10px] font-bold text-[#929bad]">#</th>{Array.from({length:maxCols},(_,i)=><th key={i} className="min-w-[150px] border-b border-r border-[#e6eaf1] px-3 py-2 font-semibold text-[#52617a]">{String.fromCharCode(65 + (i % 26))}{i >= 26 ? Math.floor(i/26) : ""}</th>)}</tr></thead><tbody>{filteredRows.map(({row,index})=><tr key={index} className="hover:bg-[#fafbfe]"><td className="border-b border-r border-[#edf0f5] bg-[#fafbfc] px-3 py-1.5 text-center text-[10px] text-[#9aa3b2]">{index+1}</td>{Array.from({length:maxCols},(_,ci)=><td key={ci} className="border-b border-r border-[#edf0f5] p-0"><input aria-label={`Row ${index+1}, column ${ci+1}`} value={String(row[ci] ?? "")} onChange={e=>updateCell(index,ci,e.target.value)} className="w-full min-w-[150px] bg-transparent px-3 py-2 text-xs text-[#43516b] outline-none focus:bg-[#eef2ff]"/></td>)}</tr>)}</tbody></table></div>
      </> : <div className="rounded-xl border border-dashed border-[#dfe5ef] px-5 py-14 text-center"><FileSpreadsheet size={34} className="mx-auto text-[#aab3c2]"/><h3 className="mt-3 text-sm font-bold text-[#52617a]">No spreadsheet loaded yet</h3><p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#929bad]">Import an Excel or CSV file to view and edit it, or create a blank workbook to start tracking your study data.</p><button onClick={()=>fileRef.current?.click()} className="mt-4 rounded-lg bg-[#5578f6] px-4 py-2.5 text-xs font-semibold text-white">Choose spreadsheet</button></div>}
      {message && <p role="status" className="mt-3 rounded-lg bg-[#f0f7ff] px-3 py-2 text-xs text-[#45628f]">{message}</p>}
      <p className="mt-4 text-[10px] leading-4 text-[#9aa3b2]">Supported formats: .xlsx, .xls and .csv. Your workbook is stored in this browser only; it is not synced to Supabase or other devices. Export to download a copy of your changes.</p>
    </section>
  </div>;
}


function AnalyticsPanel({ subjects, tasks }: { subjects: StudySubject[]; tasks: Task[] }) {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [range, setRange] = useState<"7" | "30">("7");
  

  
  useEffect(() => {
    let cancelled = false;

    async function loadAnalyticsSessions() {
      try {
        const timerData = await loadStudyData<{
          sessions: StudySession[];
          focusCount?: number;
        }>("timer");

        if (cancelled) return;

        if (timerData && Array.isArray(timerData.sessions)) {
          setSessions(timerData.sessions);
        } else {
          setSessions([]);
        }
      } catch (error) {
        console.error(
          "Could not load Analytics sessions from Supabase:",
          error
        );

        if (!cancelled) {
          setSessions([]);
        }
      }
    }

    void loadAnalyticsSessions();

    return () => {
      cancelled = true;
    };
  }, []);

  const focusSessions = sessions.filter(s => s.kind === "focus" || s.kind === "manual");
  const totalSeconds = focusSessions.reduce((sum, s) => sum + (Number(s.durationSeconds) || 0), 0);
  const allTopics = subjects.flatMap(subject => subject.topics.map(topic => ({ ...topic, subjectName: subject.name })));
  const completedTopics = allTopics.filter(t => t.status === "Completed").length;
  const taskDone = tasks.filter(t => t.done).length;
  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return h ? `${h}h ${m}m` : `${m}m`;
  };
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todaySeconds = focusSessions.reduce((sum, s) => {
    const stamp = new Date(s.startedAt).getTime();
    return stamp >= startOfToday.getTime() && stamp < startOfToday.getTime() + 86400000
      ? sum + (Number(s.durationSeconds) || 0) : sum;
  }, 0);
  const filteredSessions = focusSessions.filter(s => {
    const stamp = new Date(s.startedAt).getTime();
    return Number.isFinite(stamp) && stamp >= Date.now() - Number(range) * 86400000;
  });
  const chartData = useMemo(() => {
    const days = Number(range);
    return Array.from({ length: days }, (_, i) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (days - 1 - i));
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      const seconds = focusSessions.reduce((sum, s) => {
        const stamp = new Date(s.startedAt).getTime();
        return stamp >= date.getTime() && stamp < next.getTime() ? sum + (Number(s.durationSeconds) || 0) : sum;
      }, 0);
      return {
        day: days === 7 ? date.toLocaleDateString("en-IN", { weekday: "short" }) : date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        hours: Number((seconds / 3600).toFixed(2))
      };
    });
  }, [focusSessions, range]);
  const subjectData = useMemo(() => {
    const totals = focusSessions.reduce<Record<string, number>>((acc, s) => {
      const key = s.subject || "General";
      acc[key] = (acc[key] || 0) + (Number(s.durationSeconds) || 0);
      return acc;
    }, {});
    return Object.entries(totals).map(([subject, seconds]) => ({
      subject: subject.length > 14 ? `${subject.slice(0, 12)}…` : subject,
      hours: Number((seconds / 3600).toFixed(2))
    })).sort((a, b) => b.hours - a.hours);
  }, [focusSessions]);
  const exportReport = () => {
    const lines = [
      ["Metric", "Value"],
      ["Total study time", formatDuration(totalSeconds)],
      ["Study time today", formatDuration(todaySeconds)],
      ["Focus/manual sessions", String(focusSessions.length)],
      ["Topics completed", `${completedTopics}/${allTopics.length}`],
      ["Tasks completed", `${taskDone}/${tasks.length}`],
      [],
      ["Subject", "Study hours"],
      ...subjectData.map(item => [item.subject, String(item.hours)])
    ];
    const csv = lines.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "my-study-os-analytics.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-[18px] font-bold text-[#202b40]">Analytics & Reports</h2><p className="mt-1 text-xs text-[#929bad]">A summary of your recorded study activity and learning progress</p></div>
      <div className="flex gap-2">
        <select value={range} onChange={e => setRange(e.target.value as "7" | "30")} className="rounded-lg border border-[#e5eaf2] bg-white px-3 py-2 text-xs text-[#52617a]"><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
        <button onClick={exportReport} className="flex items-center gap-2 rounded-lg bg-[#5578f6] px-3 py-2 text-xs font-semibold text-white"><Download size={14}/>Export CSV</button>
      </div>
    </div>
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric title="Total recorded study time" value={formatDuration(totalSeconds)} sub="Focus and manual sessions" icon={Clock3} tint="blue" trend={`${focusSessions.length} sessions`} />
      <Metric title="Study time today" value={formatDuration(todaySeconds)} sub="From saved timer entries" icon={Timer} tint="purple" trend="Today" />
      <Metric title="Topic completion" value={`${allTopics.length ? Math.round(completedTopics / allTopics.length * 100) : 0}%`} sub={`${completedTopics} of ${allTopics.length} topics completed`} icon={BookOpenCheck} tint="green" trend="From your topics" />
      <Metric title="Planner tasks done" value={`${tasks.length ? Math.round(taskDone / tasks.length * 100) : 0}%`} sub={`${taskDone} of ${tasks.length} tasks marked done`} icon={Check} tint="orange" trend="Current planner" />
    </section>
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
      <div className="card p-5 sm:p-6">
        <div className="mb-4"><h3 className="text-sm font-bold text-[#202b40]">Study time trend</h3><p className="mt-1 text-[11px] text-[#929bad]">Hours recorded per day · {range === "7" ? "last 7 days" : "last 30 days"}</p></div>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}><defs><linearGradient id="analyticsStudyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5578f6" stopOpacity={0.22}/><stop offset="95%" stopColor="#5578f6" stopOpacity={0.01}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="day" tick={{fontSize:10,fill:"#929bad"}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10,fill:"#929bad"}} axisLine={false} tickLine={false} allowDecimals/><Tooltip formatter={(value) => [`${value}h`, "Study time"]}/><Area type="monotone" dataKey="hours" stroke="#5578f6" strokeWidth={2.5} fill="url(#analyticsStudyFill)"/></AreaChart>
          </ResponsiveContainer>
        </div>
        {!filteredSessions.length && <p className="mt-2 rounded-lg bg-[#f7f8fc] px-3 py-2 text-[11px] text-[#929bad]">No saved study sessions in this period yet. Use Study Timer or add a manual entry to populate this chart.</p>}
      </div>
      <div className="card p-5 sm:p-6">
        <h3 className="text-sm font-bold text-[#202b40]">Study time by subject</h3><p className="mt-1 text-[11px] text-[#929bad]">Based on saved focus and manual sessions</p>
        {subjectData.length ? <div className="mt-4 h-[260px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={subjectData} layout="vertical" margin={{left:4,right:12}}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f5"/><XAxis type="number" tick={{fontSize:10,fill:"#929bad"}} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="subject" width={82} tick={{fontSize:10,fill:"#66728a"}} axisLine={false} tickLine={false}/><Tooltip formatter={(value) => [`${value}h`, "Study time"]}/><Bar dataKey="hours" fill="#20b89a" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div> : <div className="mt-4 flex h-[260px] items-center justify-center rounded-xl bg-[#f7f8fc] px-5 text-center text-xs text-[#929bad]">No subject-wise study data yet. Record a focus session with a subject selected.</div>}
      </div>
    </section>
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <div className="card p-5 sm:p-6"><h3 className="text-sm font-bold text-[#202b40]">Learning status by topic</h3><p className="mt-1 text-[11px] text-[#929bad]">Your current Subjects & Topics status</p><div className="mt-4 space-y-4">{(["Completed","In progress","Not started"] as TopicStatus[]).map((status, i) => { const count = allTopics.filter(t => t.status === status).length; const pct = allTopics.length ? count / allTopics.length * 100 : 0; return <div key={status}><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-[#52617a]">{status}</span><span className="text-[#929bad]">{count} · {Math.round(pct)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#edf0f5]"><div className="h-full rounded-full" style={{width:`${pct}%`,background:["#20b89a","#5578f6","#cbd2df"][i]}}/></div></div>; })}</div><p className="mt-4 text-[10px] text-[#929bad]">{allTopics.length} topics across {subjects.length} subjects</p></div>
      <div className="card p-5 sm:p-6"><h3 className="text-sm font-bold text-[#202b40]">Recent study sessions</h3><p className="mt-1 text-[11px] text-[#929bad]">Latest recorded focus and manual entries</p><div className="mt-4 space-y-3">{[...focusSessions].sort((a,b)=>new Date(b.endedAt).getTime()-new Date(a.endedAt).getTime()).slice(0,6).map(s=><div key={s.id} className="flex items-center justify-between gap-3 border-b border-[#f0f2f6] pb-3 last:border-0"><div className="min-w-0"><p className="truncate text-xs font-semibold text-[#34415a]">{s.subject || "General"}</p><p className="mt-1 truncate text-[10px] text-[#929bad]">{s.topic || "General study"} · {new Date(s.endedAt).toLocaleString("en-IN")}</p></div><span className="shrink-0 text-xs font-semibold text-[#34415a]">{formatDuration(s.durationSeconds)}</span></div>)}{!focusSessions.length && <div className="rounded-xl bg-[#f7f8fc] px-3 py-8 text-center text-xs text-[#929bad]">No saved sessions yet.</div>}</div></div>
    </section>
    <p className="text-[10px] leading-4 text-[#9aa3b2]">Analytics uses your saved Study Timer sessions, Subjects & Topics, and Planner tasks from this browser. It does not invent study activity or use sample chart values. Data remains local to this browser and is not synced across devices.</p>
  </div>;
}


type CustomReminder = { id: string; enabled: boolean; time: string; note: string };
type StudyPreferences = {
  displayName: string;
  dailyTarget: number;
  reminders: CustomReminder[];
  weeklySummary: boolean;
};

const defaultStudyPreferences: StudyPreferences = {
  displayName: "Swayam Sai",
  dailyTarget: 4,
  reminders: [],
  weeklySummary: true
};

function SettingsPanel({ target, onTargetChange, displayName, onDisplayNameChange }: { target: number; onTargetChange: (value: number) => void; displayName: string; onDisplayNameChange: (value: string) => void }) {
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [prefs, setPrefs] = useState<StudyPreferences>({ ...defaultStudyPreferences, displayName, dailyTarget: target });
  const [saved, setSaved] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [restoreMessage, setRestoreMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  
useEffect(() => {
  let cancelled = false;

  async function loadSettings() {
    try {
      const cloudPrefs = await loadStudyData<StudyPreferences>("settings");

      if (cancelled) return;

      if (cloudPrefs && typeof cloudPrefs === "object") {
        const migratedReminders: CustomReminder[] =
          Array.isArray(cloudPrefs.reminders)
            ? cloudPrefs.reminders
            : [];

        const next = {
          ...defaultStudyPreferences,
          ...cloudPrefs,
          reminders: migratedReminders,
          displayName: displayName || cloudPrefs.displayName || "Student",
        };

        setPrefs(next);
        onTargetChange(next.dailyTarget);
        localStorage.setItem("study-os-settings-v1", JSON.stringify(next));
      } else {
        // No cloud settings yet: migrate the existing browser settings.
        const raw = localStorage.getItem("study-os-settings-v1");
        let next = { ...defaultStudyPreferences, displayName, dailyTarget: target };

        if (raw) {
          const parsed = JSON.parse(raw);
          next = {
            ...next,
            ...parsed,
            reminders: Array.isArray(parsed.reminders)
              ? parsed.reminders
              : parsed.remindersEnabled && parsed.reminderTime
                ? [{
                    id: "legacy-daily",
                    enabled: true,
                    time: parsed.reminderTime,
                    note: "Your daily study reminder is here.",
                  }]
                : [],
            displayName: displayName || parsed.displayName || "Student",
          };
        }

        setPrefs(next);
        onTargetChange(next.dailyTarget);
        await saveStudyData("settings", next);
      }

      if (!cancelled) setSettingsLoaded(true);
    } catch (error) {
      console.error("Could not load settings from Supabase:", error);
    }

    if (!cancelled && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }

  void loadSettings();

  return () => {
    cancelled = true;
  };
}, []);


  useEffect(() => {
    setPrefs(current => ({ ...current, displayName }));
  }, [displayName]);

  function update<K extends keyof StudyPreferences>(key: K, value: StudyPreferences[K]) {
    setPrefs(current => ({ ...current, [key]: value }));
    setSaved(false);
  }
  function addReminder() {
    update("reminders", [...prefs.reminders, { id: `rem-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, enabled: true, time: "19:00", note: "Time to study!" }]);
  }
  function updateReminder(id: string, patch: Partial<CustomReminder>) {
    update("reminders", prefs.reminders.map(reminder => reminder.id === id ? { ...reminder, ...patch } : reminder));
  }
  function removeReminder(id: string) {
    update("reminders", prefs.reminders.filter(reminder => reminder.id !== id));
  }
  
async function saveSettings() {
  const safeTarget = Math.min(
    16,
    Math.max(0.5, Number(prefs.dailyTarget) || target)
  );

  const safeName = prefs.displayName.trim() || "Student";

  const next = {
    ...prefs,
    displayName: safeName,
    dailyTarget: safeTarget,
  };

  try {
    await saveStudyData("settings", next);

    setPrefs(next);
    onTargetChange(safeTarget);
    onDisplayNameChange(safeName);

    localStorage.setItem(
      "study-os-settings-v1",
      JSON.stringify(next)
    );

    setSaved(true);
  } catch (error) {
    console.error("Could not save settings to Supabase:", error);
    setSaved(false);
    setRestoreMessage(
      "Cloud save failed. Your settings were not confirmed as saved."
    );
  }
}

  async function enableNotifications() {
    if (!("Notification" in window)) { setPermission("unsupported"); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted" && prefs.reminders.some(reminder => reminder.enabled)) {
      new Notification("My Study OS", { body: "Browser notifications are enabled for your custom reminders." });
    }
  }
  function exportBackup() {
    const keys = ["study-os-phase1","study-os-subjects-v1","study-os-timer-v1","study-os-notes-v1","study-os-excel-v1","study-os-settings-v1"];
    const data: Record<string, unknown> = { product: "My Study OS", version: 1, exportedAt: new Date().toISOString(), data: {} };
    const payload = data.data as Record<string, unknown>;
    keys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value !== null) {
        try { payload[key] = JSON.parse(value); } catch { payload[key] = value; }
      }
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "my-study-os-backup.json"; a.click();
    URL.revokeObjectURL(url);
  }
  async function restoreBackup(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.product !== "My Study OS" || !parsed.data || typeof parsed.data !== "object") throw new Error("This is not a My Study OS backup file.");
      Object.entries(parsed.data).forEach(([key, value]) => {
        if (["study-os-phase1","study-os-subjects-v1","study-os-timer-v1","study-os-notes-v1","study-os-excel-v1","study-os-settings-v1"].includes(key)) {
          localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      });
      setRestoreMessage("Backup restored. Refresh the page to reload all restored sections.");
    } catch (error) {
      setRestoreMessage(error instanceof Error ? error.message : "Could not restore this backup.");
    }
  }

  return <div className="space-y-5">
    <div><h2 className="text-[18px] font-bold text-[#202b40]">Settings</h2><p className="mt-1 text-xs text-[#929bad]">Manage your profile, study goals, reminders and local data</p></div>
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-[#eef2ff] p-2.5 text-[#5578f6]"><UserCircle size={19}/></span><div><h3 className="text-sm font-bold text-[#202b40]">Profile</h3><p className="text-[11px] text-[#929bad]">Your signed-in account profile</p></div></div>
        <label className="mb-1.5 block text-xs font-medium text-[#66728a]">Display name</label>
        <input value={prefs.displayName} onChange={e=>update("displayName",e.target.value)} className="w-full rounded-xl border border-[#e2e7f0] px-3 py-2.5 text-sm outline-none focus:border-[#5578f6]"/>
        <p className="mt-2 text-[10px] text-[#929bad]">Your display name is loaded from your signed-in Supabase profile.</p>
      </section>
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-[#f3efff] p-2.5 text-[#9674e8]"><Target size={19}/></span><div><h3 className="text-sm font-bold text-[#202b40]">Study goal</h3><p className="text-[11px] text-[#929bad]">Set your daily focused-study target</p></div></div>
        <label className="mb-1.5 block text-xs font-medium text-[#66728a]">Daily target (hours)</label>
        <input type="number" min="0.5" max="16" step="0.5" value={prefs.dailyTarget} onChange={e=>update("dailyTarget",Number(e.target.value))} className="w-full rounded-xl border border-[#e2e7f0] px-3 py-2.5 text-sm outline-none focus:border-[#5578f6]"/>
        <p className="mt-2 text-[10px] text-[#929bad]">This updates the daily target shown across your dashboard.</p>
      </section>
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#fff4e8] p-2.5 text-[#e89a42]"><BellRing size={19}/></span><div><h3 className="text-sm font-bold text-[#202b40]">Custom reminders</h3><p className="text-[11px] text-[#929bad]">Create multiple reminders with your own message</p></div></div><button onClick={addReminder} className="flex items-center gap-1.5 rounded-lg bg-[#5578f6] px-3 py-2 text-[11px] font-semibold text-white"><Plus size={13}/>Add reminder</button></div>
        {prefs.reminders.length ? <div className="space-y-3">{prefs.reminders.map((reminder, index) => <div key={reminder.id} className="rounded-xl border border-[#edf0f5] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="text-xs font-semibold text-[#34415a]">Reminder {index + 1}</span><label className="flex items-center gap-1.5 text-[10px] text-[#66728a]"><input type="checkbox" checked={reminder.enabled} onChange={e=>updateReminder(reminder.id,{enabled:e.target.checked})} className="accent-[#5578f6]"/>{reminder.enabled ? "On" : "Off"}</label></div><button onClick={()=>removeReminder(reminder.id)} className="rounded-lg p-1.5 text-[#a0a9b8] hover:bg-[#fff1f1] hover:text-red-500" aria-label="Delete reminder"><Trash2 size={14}/></button></div><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[130px_1fr]"><label className="text-[11px] font-medium text-[#66728a]">Reminder time<input type="time" value={reminder.time} onChange={e=>updateReminder(reminder.id,{time:e.target.value})} className="mt-1 block w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-sm text-[#34415a]"/></label><label className="text-[11px] font-medium text-[#66728a]">Reminder note<input type="text" value={reminder.note} onChange={e=>updateReminder(reminder.id,{note:e.target.value})} placeholder="What should this reminder say?" maxLength={180} className="mt-1 block w-full rounded-lg border border-[#e2e7f0] px-3 py-2 text-sm text-[#34415a]"/><span className="mt-1 block text-[10px] font-normal text-[#929bad]">This exact message appears in the notification at the selected time.</span></label></div></div>)}</div> : <div className="rounded-xl border border-dashed border-[#dfe5ef] px-4 py-7 text-center"><Bell size={20} className="mx-auto text-[#a3adbd]"/><p className="mt-2 text-xs font-semibold text-[#52617a]">No reminders added</p><p className="mt-1 text-[10px] text-[#929bad]">Add as many daily reminders as you need, and switch each one on or off.</p></div>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] text-[#929bad]">Browser permission: {permission}</span><button onClick={enableNotifications} className="rounded-lg border border-[#e2e7f0] px-3 py-2 text-[11px] font-semibold text-[#52617a] hover:bg-[#f7f8fc]">Enable browser notifications</button></div>
        <label className="mt-3 flex items-center gap-2 text-xs text-[#52617a]"><input type="checkbox" checked={prefs.weeklySummary} onChange={e=>update("weeklySummary",e.target.checked)} className="accent-[#5578f6]"/>Weekly study summary preference</label>
        <p className="mt-2 text-[10px] text-[#929bad]">Each enabled reminder is sent once per day at its selected time. Keep My Study OS open in a browser tab and allow notifications. Browser-closed delivery requires a future push service.</p>
      </section>
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-[#eafaf4] p-2.5 text-[#20a67e]"><Database size={19}/></span><div><h3 className="text-sm font-bold text-[#202b40]">Data backup & restore</h3><p className="text-[11px] text-[#929bad]">Keep a portable copy of your browser data</p></div></div>
        <p className="mb-4 text-xs leading-5 text-[#66728a]">Export a JSON backup of supported Study OS sections. You can restore that backup in this browser later.</p>
        <div className="flex flex-wrap gap-2"><button onClick={exportBackup} className="flex items-center gap-2 rounded-lg bg-[#5578f6] px-3 py-2.5 text-xs font-semibold text-white"><Download size={14}/>Export backup</button><button onClick={()=>fileRef.current?.click()} className="flex items-center gap-2 rounded-lg border border-[#e2e7f0] px-3 py-2.5 text-xs font-semibold text-[#52617a]"><Upload size={14}/>Restore backup</button><input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(f)void restoreBackup(f);e.currentTarget.value="";}}/></div>
        {restoreMessage && <p className="mt-3 rounded-lg bg-[#eef5ff] p-2.5 text-[11px] text-[#45618d]">{restoreMessage}</p>}
        <p className="mt-3 text-[10px] text-[#929bad]">Restoring overwrites matching local sections. Export a backup first if you want to preserve the current state.</p>
      </section>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8edf4] bg-white p-4"><div><p className="text-xs font-semibold text-[#34415a]">Save your preferences</p><p className="mt-1 text-[10px] text-[#929bad]">Changes are applied after saving.</p></div><div className="flex items-center gap-3">{saved && <span className="text-xs font-medium text-emerald-600">Saved successfully</span>}<button
  onClick={saveSettings}
  disabled={!settingsLoaded}
  className="rounded-lg bg-[#5578f6] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
>
Save settings
</button></div></div>
    <p className="text-[10px] text-[#929bad]">Settings and reminder preferences are stored locally in this browser. Custom reminders work while this app is open; Supabase sync and reminders while the browser is closed are not connected yet.</p>
  </div>;
}

function NotificationsPanel({ tasks }: { tasks: Task[] }) {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [read, setRead] = useState<string[]>([]);
  
useEffect(() => {
  let cancelled = false;

  async function loadNotifications() {
    try {
      const cloudRead = await loadStudyData<string[]>("notifications");

      if (cancelled) return;

      if (Array.isArray(cloudRead)) {
        setRead(cloudRead);
      } else {
        // Migrate existing browser read status.
        const raw = localStorage.getItem("study-os-notification-read-v1");
        const legacyRead = raw ? JSON.parse(raw) : [];
        const safeRead = Array.isArray(legacyRead) ? legacyRead : [];

        setRead(safeRead);
        await saveStudyData("notifications", safeRead);
      }
    } catch (error) {
      console.error("Could not load notifications from Supabase:", error);
    }

    if (!cancelled && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }

  void loadNotifications();

  return () => {
    cancelled = true;
  };
}, []);

  const items = tasks.filter(task=>!task.done).slice(0,5).map(task=>({id:`task-${task.id}`,title:task.title,detail:`${task.subject} · ${task.time}`,kind:"Pending study task"}));
  const unread = items.filter(item=>!read.includes(item.id)).length;
  
async function markAllRead() {
  const next = items.map(item => item.id);

  try {
    await saveStudyData("notifications", next);

    setRead(next);
    localStorage.setItem(
      "study-os-notification-read-v1",
      JSON.stringify(next)
    );
  } catch (error) {
    console.error("Could not save notification status:", error);
  }
}

  async function requestPermission() {
    if (!("Notification" in window)) { setPermission("unsupported"); return; }
    setPermission(await Notification.requestPermission());
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-[18px] font-bold text-[#202b40]">Notifications</h2><p className="mt-1 text-xs text-[#929bad]">Updates based on your current study planner</p></div><button onClick={markAllRead} disabled={!unread} className="rounded-lg border border-[#e2e7f0] px-3 py-2 text-xs font-semibold text-[#52617a] disabled:opacity-40">Mark all as read</button></div>
    <section className="card p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#eef2ff] p-2.5 text-[#5578f6]"><Bell size={19}/></span><div><h3 className="text-sm font-bold text-[#202b40]">Browser notifications</h3><p className="mt-1 text-[11px] text-[#929bad]">Permission status: {permission}</p></div></div><button onClick={requestPermission} className="rounded-lg bg-[#5578f6] px-3 py-2.5 text-xs font-semibold text-white">Request permission</button></div>{permission==="denied" && <p className="mt-3 text-[11px] text-amber-700">Notifications are blocked by your browser. Change site notification permissions in Chrome settings.</p>}{permission==="unsupported" && <p className="mt-3 text-[11px] text-[#929bad]">This browser does not support the Notifications API.</p>}</section>
    <section className="card p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-bold text-[#202b40]">Study reminders</h3><p className="mt-1 text-[11px] text-[#929bad]">{unread} unread · {items.length} pending planner tasks shown</p></div><span className="rounded-full bg-[#eef2ff] px-2.5 py-1 text-[10px] font-semibold text-[#5578f6]">Local activity</span></div>{items.length ? <div className="space-y-2">{items.map(item=><div key={item.id} className={`flex items-start gap-3 rounded-xl border p-3 ${read.includes(item.id)?"border-[#edf0f5] bg-white":"border-[#dce5ff] bg-[#f8faff]"}`}><span className="mt-0.5 rounded-lg bg-[#eef2ff] p-2 text-[#5578f6]"><CalendarDays size={15}/></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-[#34415a]">{item.title}</p><p className="mt-1 text-[10px] text-[#929bad]">{item.kind} · {item.detail}</p></div>{read.includes(item.id)?<span className="text-[10px] text-[#929bad]">Read</span>:<span className="h-2 w-2 rounded-full bg-[#5578f6]"/>}</div>)}</div>:<div className="rounded-xl bg-[#f7f8fc] px-4 py-10 text-center text-xs text-[#929bad]">You're all caught up. No pending study tasks right now.</div>}</section>
    <p className="text-[10px] text-[#929bad]">This page shows local planner reminders and browser permission status. It does not send push notifications or run scheduled alerts while the app is closed.</p>
  </div>;
}
