import {
  MapPin,
  CalendarDays,
  Clock,
  CheckCircle2,
  LayoutDashboard,
  Compass,
  History,
  User,
  LogOut,
  Bell,
  ArrowUpRight,
  Navigation,
  Ticket,
} from "lucide-react";
import { Link } from "react-router-dom";
// import { User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../../services/authService";

const StudentDashboard = () => {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("geoattend_user") || "{}"
  );

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  const workshops = [
    {
      title: "AI & Machine Learning Workshop",
      organizer: "Computer Science Department",
      date: "12 December 2026",
      time: "10:00 AM",
      location: "Seminar Hall",
      status: "Registered",
      color: "violet",
    },
    {
      title: "Full Stack Development",
      organizer: "Technical Club",
      date: "15 December 2026",
      time: "02:00 PM",
      location: "Innovation Lab",
      status: "Registered",
      color: "cyan",
    },
  ];

  return (
    <div className="dashboard-shell min-h-screen bg-[#080b14] text-white flex">

      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-white/10 bg-[#0c101c] p-6">

        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
            <Navigation className="text-cyan-400" size={22} />
          </div>

          <h1 className="text-xl font-bold">
            Geo<span className="text-cyan-400">Attend</span>
          </h1>
        </div>

        <p className="text-xs text-gray-500 uppercase tracking-widest mb-4">
          Workspace
        </p>

        <nav className="space-y-2">

          <button className="w-full flex items-center gap-3 p-3 rounded-xl bg-violet-600/20 text-violet-300">
            <LayoutDashboard size={19} />
            Dashboard
          </button>

          <button
  onClick={() => navigate("/student/explore-workshops")}
  className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
>
  <Compass size={19} />
  Explore Workshops
</button>

          <button
  onClick={() => navigate("/student/my-registrations")}
  className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
>
  <History size={19} />
  <span>My Registrations</span>
</button>

         <button
  onClick={() => navigate("/student/profile")}
  className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition"
>
  <User size={19} />
  My Profile
</button>
        </nav>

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

      {/* Main Content */}
      <main className="flex-1 min-w-0">

        {/* Topbar */}
        <header className="h-20 border-b border-white/10 flex items-center justify-between px-5 md:px-10">

          <div>
            <p className="text-sm text-gray-400">Student Portal</p>
            <h2 className="text-lg font-semibold">Dashboard</h2>
          </div>

          <div className="flex items-center gap-5">

            <button className="relative text-gray-400 hover:text-white">
              <Bell size={21} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-cyan-400 rounded-full" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center font-bold">
                {user.name?.charAt(0)?.toUpperCase() || "S"}
              </div>

              <div className="hidden sm:block">
                <p className="text-sm font-medium">
                  {user.name || "Student"}
                </p>
                <p className="text-xs text-gray-500">Student</p>
              </div>
            </div>

          </div>
        </header>

        {/* Dashboard Body */}
        <div className="p-5 md:p-10 max-w-7xl mx-auto">

          {/* Welcome */}
          <div className="mb-10">
            <p className="text-cyan-400 text-sm font-medium mb-2">
              YOUR WORKSHOP EXPERIENCE STARTS HERE
            </p>

            <h1 className="text-3xl md:text-4xl font-bold mb-3">
              Welcome back, {user.name?.split(" ")[0] || "Student"}!
            </h1>

            <p className="text-gray-400">
              Discover workshops, verify your presence and track your attendance.
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">

            {[
              {
                label: "Registered Workshops",
                value: "02",
                icon: Ticket,
                color: "violet",
              },
              {
                label: "Attended Workshops",
                value: "08",
                icon: CheckCircle2,
                color: "cyan",
              },
              {
                label: "Attendance Rate",
                value: "92%",
                icon: CalendarDays,
                color: "green",
              },
              {
                label: "Upcoming Events",
                value: "02",
                icon: Clock,
                color: "orange",
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="bg-[#111827] border border-white/10 rounded-2xl p-6 hover:border-violet-500/40 transition"
                >
                  <div className="flex justify-between items-center mb-5">
                    <p className="text-sm text-gray-400">{stat.label}</p>

                    <div className="p-2 rounded-xl bg-white/5">
                      <Icon size={20} className="text-cyan-400" />
                    </div>
                  </div>

                  <h3 className="text-3xl font-bold">{stat.value}</h3>
                </div>
              );
            })}

          </div>

          {/* Location Verification */}
          <div className="bg-gradient-to-r from-violet-900/40 to-cyan-900/20 border border-violet-500/20 rounded-2xl p-6 md:p-8 mb-10">

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

              <div className="flex gap-4">
                <div className="w-14 h-14 rounded-2xl bg-violet-500/20 flex items-center justify-center">
                  <MapPin size={28} className="text-cyan-400" />
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    Location Verification
                  </h3>

                  <p className="text-sm text-gray-400 max-w-lg">
                    Your location will be verified when you check in to a registered workshop.
                  </p>

                  <p className="text-xs text-yellow-400 mt-3">
                    Location permission required for attendance.
                  </p>
                </div>
              </div>

              <button className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-medium transition flex items-center justify-center gap-2">
                <Navigation size={17} />
                Enable Location
              </button>

            </div>
          </div>

          {/* Upcoming Workshops */}
          <div className="flex items-center justify-between mb-6">

            <div>
              <h2 className="text-xl font-bold">Upcoming Workshops</h2>
              <p className="text-sm text-gray-500 mt-1">
                Your registered events
              </p>
            </div>

           <button
  onClick={() => navigate("/student/explore-workshops")}
  className="text-cyan-400 text-sm flex items-center gap-2 hover:text-cyan-300"
>
  Explore All <ArrowUpRight size={17} />
</button>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {workshops.map((workshop) => (
              <div
                key={workshop.title}
                className="bg-[#111827] border border-white/10 rounded-2xl p-6 hover:border-violet-500/40 transition"
              >

                <div className="flex items-start justify-between mb-5">

                  <div className="p-3 rounded-xl bg-violet-500/10">
                    <CalendarDays className="text-violet-400" size={23} />
                  </div>

                  <span className="text-xs px-3 py-1.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                    {workshop.status}
                  </span>

                </div>

                <h3 className="text-lg font-semibold mb-2">
                  {workshop.title}
                </h3>

                <p className="text-sm text-gray-500 mb-5">
                  {workshop.organizer}
                </p>

                <div className="space-y-3 text-sm text-gray-400">

                  <div className="flex items-center gap-3">
                    <CalendarDays size={16} className="text-cyan-400" />
                    {workshop.date}
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock size={16} className="text-cyan-400" />
                    {workshop.time}
                  </div>

                  <div className="flex items-center gap-3">
                    <MapPin size={16} className="text-cyan-400" />
                    {workshop.location}
                  </div>

                </div>

                <button className="w-full mt-6 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition text-sm font-medium">
                  View Workshop Details
                </button>

              </div>
            ))}

          </div>

          <p className="text-center text-xs text-gray-600 mt-12">
            GeoAttend © 2026 — Smart Attendance. Verified Presence.
          </p>

        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;