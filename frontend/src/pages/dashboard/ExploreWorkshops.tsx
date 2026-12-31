import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  Search,
  RefreshCw,
  Navigation,
  CheckCircle2,
  Ticket,
  Compass,
  CircleAlert,
} from "lucide-react";

import api from "../../services/api";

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

type Registration = {
  _id: string;
  workshop: string | Workshop;
  status: string;
};

type WorkshopsResponse = {
  count: number;
  workshops: Workshop[];
};

type RegistrationsResponse = {
  count: number;
  registrations: Registration[];
};

const formatDate = (value: string) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const getWorkshopStatus = (workshop: Workshop) => {
  const datePart = String(workshop.date).slice(0, 10);

  const start = new Date(
    `${datePart}T${workshop.startTime}:00`
  );

  const end = new Date(
    `${datePart}T${workshop.endTime}:00`
  );

  const now = new Date();

  if (Number.isNaN(start.getTime())) return "Upcoming";

  if (now < start) return "Upcoming";

  if (!Number.isNaN(end.getTime()) && now <= end) {
    return "Ongoing";
  }

  return "Completed";
};

const getWorkshopId = (registration: Registration) => {
  return typeof registration.workshop === "string"
    ? registration.workshop
    : registration.workshop?._id;
};

const ExploreWorkshops = () => {
  const navigate = useNavigate();

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [registeringId, setRegisteringId] = useState("");

  // Fetch all workshops
  const fetchWorkshops = useCallback(async () => {
    try {
      setError("");

      const response = await api.get<WorkshopsResponse | Workshop[]>(
        "/workshops"
      );

      const data = response.data;

      const workshopList = Array.isArray(data)
        ? data
        : data.workshops ?? [];

      setWorkshops(workshopList);
    } catch (err: any) {
      console.error("Workshop fetching error:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load workshops. Please try again."
      );
    }
  }, []);

  // Fetch registrations of logged-in student
  const fetchRegistrations = useCallback(async () => {
    try {
      const response = await api.get<RegistrationsResponse>(
        "/registrations/my-registrations"
      );

      const ids = (response.data.registrations ?? [])
        .filter((registration) => registration.status === "registered")
        .map(getWorkshopId)
        .filter((id): id is string => Boolean(id));

      setRegisteredIds(ids);
    } catch (err) {
      console.error("Registration fetching error:", err);
    }
  }, []);

  // Initial loading
  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      await Promise.all([
        fetchWorkshops(),
        fetchRegistrations(),
      ]);
    } finally {
      setLoading(false);
    }
  }, [fetchWorkshops, fetchRegistrations]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Refresh
  const handleRefresh = async () => {
    setRefreshing(true);

    await loadData();

    setRefreshing(false);
  };

  // Register student
  const handleRegister = async (workshopId: string) => {
    try {
      setRegisteringId(workshopId);
      setMessage("");
      setError("");

      await api.post(`/registrations/${workshopId}`);

      setRegisteredIds((previous) =>
        previous.includes(workshopId)
          ? previous
          : [...previous, workshopId]
      );

      setMessage("Successfully registered for the workshop!");

      await fetchRegistrations();
    } catch (err: any) {
      console.error("Registration error:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to register for this workshop."
      );

      // Refresh registration status in case it was already registered
      await fetchRegistrations();
    } finally {
      setRegisteringId("");
    }
  };

  // Search
  const filteredWorkshops = useMemo(() => {
    const query = search.trim().toLowerCase();

    return workshops.filter((workshop) => {
      return (
        workshop.title?.toLowerCase().includes(query) ||
        workshop.venue?.toLowerCase().includes(query) ||
        workshop.description?.toLowerCase().includes(query)
      );
    });
  }, [workshops, search]);

  return (
    <div className="min-h-screen bg-[#080B12] text-white">

      {/* HEADER */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0C101C]/95 backdrop-blur-xl">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">

          <div>
            <p className="text-sm text-gray-400">
              Student Portal
            </p>

            <h1 className="mt-1 text-2xl font-bold">
              Explore Workshops
            </h1>
          </div>

          <button
            onClick={() => navigate("/student/dashboard")}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10"
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>

        </div>
      </header>

      {/* MAIN */}
      <main className="w-full px-5 py-9 sm:px-8 lg:px-12 xl:px-16">

        {/* INTRO */}
        <section className="mb-9">

          <div className="mb-3 flex items-center gap-2 text-cyan-400">
            <Compass size={20} />

            <span className="text-sm font-semibold uppercase tracking-widest">
              Discover & Learn
            </span>
          </div>

          <h2 className="font-heading text-3xl font-bold sm:text-4xl">
            Find your next workshop.
          </h2>

          <p className="mt-3 max-w-2xl text-gray-400">
            Explore upcoming workshops, discover new skills
            and register to secure your place.
          </p>

        </section>

        {/* STATS */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {[
            {
              label: "Available Workshops",
              value: workshops.length,
              icon: CalendarDays,
            },
            {
              label: "My Registrations",
              value: registeredIds.length,
              icon: Ticket,
            },
            {
              label: "Search Results",
              value: filteredWorkshops.length,
              icon: Search,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-[#111827] p-6"
              >
                <div className="mb-4 flex items-center justify-between">

                  <p className="text-sm text-gray-400">
                    {stat.label}
                  </p>

                  <div className="rounded-xl bg-cyan-400/10 p-2">
                    <Icon size={20} className="text-cyan-400" />
                  </div>

                </div>

                <h3 className="text-3xl font-bold">
                  {stat.value.toString().padStart(2, "0")}
                </h3>

              </div>
            );
          })}

        </section>

        {/* SEARCH AND REFRESH */}
        <section className="mb-8 flex flex-col gap-4 sm:flex-row">

          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workshops, venues..."
              className="w-full rounded-xl border border-white/10 bg-[#111827] py-4 pl-12 pr-4 text-center text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
            />

          </div>

          <button
            onClick={() => void handleRefresh()}
            disabled={loading || refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#111827] px-6 py-4 text-sm font-medium text-gray-300 transition hover:border-violet-500/50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            Refresh
          </button>

        </section>

        {/* MESSAGES */}
        {message && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            <CheckCircle2 size={19} />
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <CircleAlert size={19} />
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4">

            <RefreshCw
              size={35}
              className="animate-spin text-cyan-400"
            />

            <p className="text-gray-400">
              Loading workshops...
            </p>

          </div>
        ) : filteredWorkshops.length === 0 ? (

          /* EMPTY STATE */
          <div className="rounded-2xl border border-white/10 bg-[#111827] px-6 py-20 text-center">

            <Compass
              size={45}
              className="mx-auto mb-5 text-gray-600"
            />

            <h3 className="text-xl font-semibold">
              {error
                ? "Unable to display workshops"
                : workshops.length === 0
                ? "No workshops available"
                : "No matching workshops"}
            </h3>

            <p className="mt-3 text-sm text-gray-500">
              {error
                ? "Check your backend connection and try again."
                : "Try another search or check back later for new workshops."}
            </p>

            <button
              onClick={() => void handleRefresh()}
              className="mt-6 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold transition hover:bg-violet-500"
            >
              Try Again
            </button>

          </div>

        ) : (

          /* WORKSHOP CARDS */
          <div className="grid gap-6 xl:grid-cols-2">

            {filteredWorkshops.map((workshop) => {
              const isRegistered = registeredIds.includes(workshop._id);

              const status = getWorkshopStatus(workshop);

              const isCompleted = status === "Completed";

              const isRegistering = registeringId === workshop._id;

              return (
                <article
                  key={workshop._id}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827] transition hover:-translate-y-1 hover:border-violet-500/40"
                >

                  {/* CARD HEADER */}
                  <div className="border-b border-white/10 p-6">

                    <div className="mb-4 flex items-center justify-between">

                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300">
                        WORKSHOP
                      </span>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          status === "Upcoming"
                            ? "bg-cyan-500/10 text-cyan-400"
                            : status === "Ongoing"
                            ? "bg-green-500/10 text-green-400"
                            : "bg-gray-500/10 text-gray-400"
                        }`}
                      >
                        {status}
                      </span>

                    </div>

                    <h3 className="text-xl font-bold sm:text-2xl">
                      {workshop.title}
                    </h3>

                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-400">
                      {workshop.description}
                    </p>

                  </div>

                  {/* CARD DETAILS */}
                  <div className="space-y-5 p-6">

                    <div className="grid gap-5 sm:grid-cols-2">

                      <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-cyan-400/10 p-3">
                          <CalendarDays
                            size={19}
                            className="text-cyan-400"
                          />
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Date
                          </p>

                          <p className="mt-1 text-sm font-medium">
                            {formatDate(workshop.date)}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-violet-400/10 p-3">
                          <Clock3
                            size={19}
                            className="text-violet-400"
                          />
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Time
                          </p>

                          <p className="mt-1 text-sm font-medium">
                            {workshop.startTime} – {workshop.endTime}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-center gap-3 sm:col-span-2">

                        <div className="rounded-xl bg-emerald-400/10 p-3">
                          <MapPin
                            size={19}
                            className="text-emerald-400"
                          />
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Venue
                          </p>

                          <p className="mt-1 text-sm font-medium">
                            {workshop.venue}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-blue-400/10 p-3">
                          <Users
                            size={19}
                            className="text-blue-400"
                          />
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Maximum Capacity
                          </p>

                          <p className="mt-1 text-sm font-medium">
                            {workshop.capacity} students
                          </p>
                        </div>

                      </div>

                      <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-purple-400/10 p-3">
                          <Navigation
                            size={19}
                            className="text-purple-400"
                          />
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Geofence Radius
                          </p>

                          <p className="mt-1 text-sm font-medium">
                            {workshop.radius} metres
                          </p>
                        </div>

                      </div>

                    </div>

                    {/* ACTIONS */}
                    <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row">

                      <a
                        href={`https://www.openstreetmap.org/?mlat=${workshop.latitude}&mlon=${workshop.longitude}#map=18/${workshop.latitude}/${workshop.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5"
                      >
                        <Navigation size={17} />
                        View Location
                      </a>

                      <button
                        onClick={() => void handleRegister(workshop._id)}
                        disabled={
                          isRegistered ||
                          isCompleted ||
                          Boolean(registeringId)
                        }
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
                          isRegistered
                            ? "cursor-not-allowed border border-green-500/20 bg-green-500/10 text-green-400"
                            : isCompleted
                            ? "cursor-not-allowed border border-white/10 bg-white/5 text-gray-500"
                            : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:brightness-110"
                        } disabled:opacity-70`}
                      >

                        {isRegistered ? (
                          <>
                            <CheckCircle2 size={18} />
                            Already Registered
                          </>
                        ) : isCompleted ? (
                          "Workshop Completed"
                        ) : isRegistering ? (
                          <>
                            <RefreshCw
                              size={17}
                              className="animate-spin"
                            />
                            Registering...
                          </>
                        ) : (
                          <>
                            <Ticket size={18} />
                            Register Now
                          </>
                        )}

                      </button>

                    </div>

                  </div>

                </article>
              );
            })}

          </div>
        )}

        {/* FOOTER */}
        <footer className="mt-14 border-t border-white/10 py-7 text-center text-xs text-gray-600">
          GeoAttend © 2026 — Smart Attendance. Verified Presence.
        </footer>

      </main>
    </div>
  );
};

export default ExploreWorkshops;