import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  CalendarDays,
  Users,
  MapPin,
  Plus,
  Clock,
  CheckCircle2,
  LogOut,
  Bell,
  Navigation,
  ArrowUpRight,
  Settings,
  ClipboardList,
  CalendarClock,
  CalendarCheck,
  RefreshCw,
  CircleAlert,
} from "lucide-react";

import { logoutUser } from "../../services/authService";
import api from "../../services/api";

// Workshop Type
type Workshop = {
  _id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  latitude: number;
  longitude: number;
  radius: number;
  capacity: number;
};

type WorkshopStatus = "Upcoming" | "Ongoing" | "Completed";

type WorkshopsResponse = {
  count: number;
  workshops: Workshop[];
};

// Get Workshop Status
const getWorkshopStatus = (workshop: Workshop): WorkshopStatus => {
  const datePart = String(workshop.date).slice(0, 10);

  const start = new Date(`${datePart}T${workshop.startTime}:00`);
  const end = new Date(`${datePart}T${workshop.endTime}:00`);

  const now = new Date();

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "Upcoming";
  }

  if (now < start) return "Upcoming";
  if (now <= end) return "Ongoing";

  return "Completed";
};

// Format Date
const formatDate = (value: string) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
};

const OrganizerDashboard = () => {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("geoattend_user") || "{}"
  );

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Logout
  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  // Fetch Organizer Workshops
  const fetchWorkshops = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<WorkshopsResponse>(
        "/workshops/my-workshops"
      );

      setWorkshops(response.data.workshops ?? []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load workshops. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkshops();
  }, [fetchWorkshops]);

  // Calculate Statistics
  const counts = useMemo(() => {
    const upcoming = workshops.filter(
      (workshop) => getWorkshopStatus(workshop) === "Upcoming"
    ).length;

    const ongoing = workshops.filter(
      (workshop) => getWorkshopStatus(workshop) === "Ongoing"
    ).length;

    const completed = workshops.filter(
      (workshop) => getWorkshopStatus(workshop) === "Completed"
    ).length;

    return {
      total: workshops.length,
      upcoming,
      ongoing,
      completed,
    };
  }, [workshops]);

  // Statistics Cards
  const stats = [
    {
      label: "Total Workshops",
      value: counts.total,
      icon: CalendarDays,
    },
    {
      label: "Upcoming Workshops",
      value: counts.upcoming,
      icon: CalendarClock,
    },
    {
      label: "Ongoing Workshops",
      value: counts.ongoing,
      icon: Clock,
    },
    {
      label: "Completed Workshops",
      value: counts.completed,
      icon: CheckCircle2,
    },
  ];

  // Status Colors
  const statusStyles: Record<WorkshopStatus, string> = {
    Upcoming:
      "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",

    Ongoing:
      "bg-green-500/10 text-green-400 border-green-500/20",

    Completed:
      "bg-gray-500/10 text-gray-400 border-gray-500/20",
  };

  // Display Latest Workshops
  const recentWorkshops = useMemo(
    () =>
      [...workshops]
        .sort(
          (a, b) =>
            new Date(a.date).getTime() - new Date(b.date).getTime()
        )
        .slice(0, 4),
    [workshops]
  );

  return (
    <div className="dashboard-shell min-h-screen bg-[#080b14] text-white flex">

      {/* SIDEBAR */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-white/10 bg-[#0c101c] p-6">

        {/* LOGO */}
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
            <Navigation className="text-cyan-400" size={22} />
          </div>

          <h1 className="text-xl font-bold">
            Geo<span className="text-cyan-400">Attend</span>
          </h1>
        </div>

        <p className="text-xs text-gray-500 uppercase tracking-widest mb-4">
          Management
        </p>

        {/* NAVIGATION */}
        <nav className="space-y-2">

          <button
            onClick={() => navigate("/organizer/dashboard")}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-violet-600/20 text-violet-300"
          >
            <LayoutDashboard size={19} />
            Dashboard
          </button>

          <button
            onClick={() => navigate("/organizer/my-workshops")}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
          >
            <CalendarDays size={19} />
            My Workshops
          </button>

          <button
            onClick={() => navigate("/organizer/participants")}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
          >
            <Users size={19} />
            Participants
          </button>

          <button
            onClick={() => navigate("/organizer/attendance-reports")}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
          >
            <ClipboardList size={19} />
            Attendance Reports
          </button>

          <button
            onClick={() => navigate("/organizer/settings")}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
          >
            <Settings size={19} />
            Settings
          </button>

        </nav>

        {/* LOGOUT */}
        <div className="mt-auto">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-red-400 hover:bg-red-500/10 transition"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0">

        {/* TOPBAR */}
        <header className="h-20 border-b border-white/10 flex items-center justify-between px-5 md:px-10">

          <div>
            <p className="text-sm text-gray-400">
              Organizer Portal
            </p>

            <h2 className="text-lg font-semibold">
              Dashboard
            </h2>
          </div>

          <div className="flex items-center gap-5">

            <button className="relative text-gray-400 hover:text-white">
              <Bell size={21} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-cyan-400 rounded-full" />
            </button>

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center font-bold">
                {user.name?.charAt(0)?.toUpperCase() || "O"}
              </div>

              <div className="hidden sm:block">
                <p className="text-sm font-medium">
                  {user.name || "Organizer"}
                </p>

                <p className="text-xs text-gray-500">
                  Workshop Organizer
                </p>
              </div>

            </div>

          </div>
        </header>

        {/* DASHBOARD BODY */}
        <div className="p-5 md:p-10 max-w-7xl mx-auto">

          {/* WELCOME */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-10">

            <div>
              <p className="text-cyan-400 text-sm font-medium mb-2">
                WORKSHOP MANAGEMENT CENTER
              </p>

              <h1 className="text-3xl md:text-4xl font-bold mb-3">
                Welcome, {user.name?.split(" ")[0] || "Organizer"}!
              </h1>

              <p className="text-gray-400">
                Create workshops, manage participants and monitor attendance.
              </p>
            </div>

            <button
              onClick={() => navigate("/organizer/create-workshop")}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-90 transition font-medium"
            >
              <Plus size={19} />
              Create Workshop
            </button>

          </div>

          {/* STATISTICS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">

            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="bg-[#111827] border border-white/10 rounded-2xl p-6 hover:border-violet-500/40 transition"
                >
                  <div className="flex justify-between items-center mb-5">

                    <p className="text-sm text-gray-400">
                      {stat.label}
                    </p>

                    <div className="p-2 rounded-xl bg-white/5">
                      <Icon size={20} className="text-cyan-400" />
                    </div>

                  </div>

                  <h3 className="text-3xl font-bold">
                    {String(stat.value).padStart(2, "0")}
                  </h3>

                </div>
              );
            })}

          </div>

          {/* GEOFENCE MONITORING */}
          <div className="bg-gradient-to-r from-violet-900/40 to-cyan-900/20 border border-violet-500/20 rounded-2xl p-6 md:p-8 mb-10">

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

              <div className="flex gap-4">

                <div className="w-14 h-14 shrink-0 rounded-2xl bg-violet-500/20 flex items-center justify-center">
                  <MapPin size={28} className="text-cyan-400" />
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    Geofence Monitoring
                  </h3>

                  <p className="text-sm text-gray-400 max-w-lg">
                    Define geographical boundaries for your workshops and verify student presence.
                  </p>

                  <p className="text-xs text-green-400 mt-3">
                    Location-based attendance management
                  </p>
                </div>

              </div>

              <button
                onClick={() => navigate("/organizer/my-workshops")}
                className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-medium transition flex items-center justify-center gap-2"
              >
                <Navigation size={17} />
                My Workshops
              </button>

            </div>
          </div>

          {/* WORKSHOP LIST HEADER */}
          <div className="flex items-center justify-between mb-6">

            <div>
              <h2 className="text-xl font-bold">
                Your Workshops
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Manage your upcoming events
              </p>
            </div>

            <button
              onClick={() => navigate("/organizer/my-workshops")}
              className="text-cyan-400 text-sm flex items-center gap-2 hover:text-cyan-300"
            >
              My Workshops
              <ArrowUpRight size={17} />
            </button>

          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              <CircleAlert size={18} />
              {error}
            </div>
          )}

          {/* LOADING */}
          {loading ? (

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-64 rounded-2xl bg-[#111827] border border-white/10 animate-pulse"
                />
              ))}
            </div>

          ) : recentWorkshops.length === 0 ? (

            /* EMPTY STATE */
            <div className="bg-[#111827] border border-white/10 rounded-2xl p-10 md:p-16 text-center">

              <div className="w-16 h-16 mx-auto rounded-2xl bg-violet-500/10 flex items-center justify-center mb-6">
                <CalendarCheck size={30} className="text-violet-400" />
              </div>

              <h3 className="text-xl font-bold mb-3">
                No workshops created yet
              </h3>

              <p className="text-sm text-gray-400 max-w-md mx-auto leading-6">
                Create your first workshop to start managing registrations and location-based attendance.
              </p>

              <button
                onClick={() => navigate("/organizer/create-workshop")}
                className="mt-7 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-medium transition inline-flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                Create Your First Workshop
              </button>

            </div>

          ) : (

            /* WORKSHOP CARDS */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {recentWorkshops.map((workshop) => {
                const status = getWorkshopStatus(workshop);

                return (
                  <div
                    key={workshop._id}
                    className="bg-[#111827] border border-white/10 rounded-2xl p-6 hover:border-violet-500/40 transition"
                  >

                    {/* CARD HEADER */}
                    <div className="flex items-start justify-between mb-5">

                      <div className="p-3 rounded-xl bg-violet-500/10">
                        <CalendarDays
                          className="text-violet-400"
                          size={23}
                        />
                      </div>

                      <span
                        className={`text-xs px-3 py-1.5 rounded-full border ${statusStyles[status]}`}
                      >
                        {status}
                      </span>

                    </div>

                    {/* TITLE */}
                    <h3 className="text-lg font-semibold mb-2">
                      {workshop.title}
                    </h3>

                    <p className="text-sm text-gray-500 mb-5 line-clamp-2">
                      {workshop.description}
                    </p>

                    {/* DETAILS */}
                    <div className="space-y-3 text-sm text-gray-400">

                      <div className="flex items-center gap-3">
                        <CalendarDays size={16} className="text-cyan-400 shrink-0" />
                        {formatDate(workshop.date)}
                      </div>

                      <div className="flex items-center gap-3">
                        <Clock size={16} className="text-cyan-400 shrink-0" />
                        {workshop.startTime} – {workshop.endTime}
                      </div>

                      <div className="flex items-center gap-3">
                        <MapPin size={16} className="text-cyan-400 shrink-0" />
                        <span className="break-words">
                          {workshop.venue}
                        </span>
                      </div>

                    </div>

                    {/* CAPACITY AND GEOFENCE */}
                    <div className="flex flex-wrap items-center gap-5 mt-5 pt-5 border-t border-white/10 text-xs text-gray-400">

                      <span className="flex items-center gap-2">
                        <Users size={15} className="text-cyan-400" />
                        Capacity: {workshop.capacity}
                      </span>

                      <span className="flex items-center gap-2">
                        <MapPin size={15} className="text-violet-400" />
                        Radius: {workshop.radius}m
                      </span>

                    </div>

                    {/* LOCATION */}
                    <button
                      onClick={() =>
                        window.open(
                          `https://www.openstreetmap.org/?mlat=${workshop.latitude}&mlon=${workshop.longitude}#map=17/${workshop.latitude}/${workshop.longitude}`,
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                      className="w-full mt-6 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <MapPin size={16} className="text-cyan-400" />
                      View Workshop Location
                      <ArrowUpRight size={16} />
                    </button>

                  </div>
                );
              })}

            </div>
          )}

          {/* FOOTER */}
          <p className="text-center text-xs text-gray-600 mt-12">
            GeoAttend © 2026 — Smart Attendance. Verified Presence.
          </p>

        </div>
      </main>
    </div>
  );
};

export default OrganizerDashboard;