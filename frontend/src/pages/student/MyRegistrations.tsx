import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  Navigation,
  RefreshCw,
  Ticket,
  CheckCircle2,
  Search,
  CircleAlert,
  MapPinned,
  LogIn,
  LogOut,
  ShieldCheck,
  Timer,
} from "lucide-react";

import api from "../../services/api";

interface Workshop {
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
}

type AttendanceStatus =
  | "not_checked_in"
  | "checked_in"
  | "checked_out";

interface Registration {
  _id: string;
  status: string;
  registeredAt: string;
  attendanceStatus: AttendanceStatus;
  checkInAt?: string;
  checkOutAt?: string;
  totalVerifiedSeconds: number;
  workshop: Workshop;
}

interface RegistrationResponse {
  count: number;
  registrations: Registration[];
}

interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

const VERIFY_INTERVAL = 30_000;
const ATTENDANCE_THRESHOLD = 65;

export default function MyRegistrations() {
  const navigate = useNavigate();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<Record<string, string>>({});

  const verifyingIds = useRef<Set<string>>(new Set());

  const fetchRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<RegistrationResponse>(
        "/registrations/my-registrations"
      );

      setRegistrations(response.data.registrations || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load your registrations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  // Obtain a fresh GPS position.
  // GET CURRENT GPS LOCATION
const getCurrentLocation = (): Promise<GPSLocation> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support GPS location."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location: GPSLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        // DEBUG GPS INFORMATION
        console.log("========== GEOATTEND GPS ==========");
        console.log("Latitude:", location.latitude);
        console.log("Longitude:", location.longitude);
        console.log("Accuracy:", location.accuracy, "metres");
        console.log("===================================");

        resolve(location);
      },

      (gpsError) => {
        console.error("GPS ERROR:", gpsError);

        if (gpsError.code === 1) {
          reject(
            new Error("Location permission denied. Allow location access.")
          );
        } else if (gpsError.code === 2) {
          reject(
            new Error("Your current location is unavailable.")
          );
        } else {
          reject(
            new Error("GPS request timed out. Please try again.")
          );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  });
};
  // Convert workshop date and time from IST into a JavaScript Date.
  const getWorkshopDateTime = (
    date: string,
    time: string
  ): Date => {
    const [hours, minutes] = time.split(":").map(Number);
    const parsedDate = new Date(date);

    const year = parsedDate.getUTCFullYear();
    const month = parsedDate.getUTCMonth();
    const day = parsedDate.getUTCDate();

    return new Date(
      Date.UTC(year, month, day, hours, minutes) -
        330 * 60 * 1000
    );
  };

  const getDurationSeconds = (workshop: Workshop): number => {
    const start = getWorkshopDateTime(
      workshop.date,
      workshop.startTime
    );

    const end = getWorkshopDateTime(
      workshop.date,
      workshop.endTime
    );

    return Math.max(
      0,
      Math.floor((end.getTime() - start.getTime()) / 1000)
    );
  };

  const getAttendancePercentage = (
    registration: Registration
  ): number => {
    const duration = getDurationSeconds(registration.workshop);

    if (duration <= 0) return 0;

    return Math.min(
      100,
      Math.round(
        ((registration.totalVerifiedSeconds || 0) / duration) * 100
      )
    );
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }

    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }

    return `${remainingSeconds}s`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const openLocation = (workshop: Workshop) => {
    window.open(
      `https://www.google.com/maps?q=${workshop.latitude},${workshop.longitude}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const updateMessage = (id: string, message: string) => {
    setMessages((previous) => ({
      ...previous,
      [id]: message,
    }));
  };

  const setBusy = (id: string, busy: boolean) => {
    setBusyIds((previous) =>
      busy
        ? [...new Set([...previous, id])]
        : previous.filter((item) => item !== id)
    );
  };

  // GPS CHECK-IN
  const handleCheckIn = async (registration: Registration) => {
    const workshop = registration.workshop;
    const id = workshop._id;

    try {
      setBusy(id, true);
      updateMessage(id, "Getting your current GPS location...");

      const location = await getCurrentLocation();

      updateMessage(id, "Verifying your workshop location...");

      const response = await api.post(
        `/registrations/${id}/check-in`,
        location
      );

      updateMessage(
        id,
        response.data.message || "Successfully checked in!"
      );

      await fetchRegistrations();
    } catch (err: any) {
      updateMessage(
        id,
        err.response?.data?.message ||
          err.message ||
          "Unable to check in."
      );
    } finally {
      setBusy(id, false);
    }
  };

  // PERIODIC GPS VERIFICATION
  const verifyStudentPresence = useCallback(
    async (registration: Registration) => {
      const workshopId = registration.workshop._id;

      if (verifyingIds.current.has(workshopId)) return;

      verifyingIds.current.add(workshopId);

      try {
        const location = await getCurrentLocation();

        const response = await api.post(
          `/registrations/${workshopId}/verify-presence`,
          location
        );

        const totalSeconds =
          response.data.totalVerifiedSeconds ?? 0;

        setRegistrations((previous) =>
          previous.map((item) =>
            item.workshop._id === workshopId
              ? {
                  ...item,
                  totalVerifiedSeconds: totalSeconds,
                }
              : item
          )
        );

        updateMessage(
          workshopId,
          `Presence verified. +${response.data.verifiedSecondsAdded || 0} seconds counted.`
        );
      } catch (err: any) {
        updateMessage(
          workshopId,
          err.response?.data?.message ||
            err.message ||
            "Presence verification failed. This interval was not confirmed."
        );

        // Refresh server state if the session is no longer active.
        if (err.response?.status === 400) {
          await fetchRegistrations();
        }
      } finally {
        verifyingIds.current.delete(workshopId);
      }
    },
    [fetchRegistrations]
  );

  // Start/resume automatic verification for checked-in workshops.
  useEffect(() => {
    const activeRegistrations = registrations.filter(
      (registration) =>
        registration.status === "registered" &&
        registration.attendanceStatus === "checked_in"
    );

    if (activeRegistrations.length === 0) return;

    const intervals = activeRegistrations.map((registration) => {
      const workshop = registration.workshop;

      const workshopEnd = getWorkshopDateTime(
        workshop.date,
        workshop.endTime
      );

      return window.setInterval(() => {
        if (Date.now() >= workshopEnd.getTime()) return;

        verifyStudentPresence(registration);
      }, VERIFY_INTERVAL);
    });

    return () => {
      intervals.forEach((interval) => window.clearInterval(interval));
    };
  }, [registrations, verifyStudentPresence]);

  // GPS CHECK-OUT
  const handleCheckOut = async (registration: Registration) => {
    const id = registration.workshop._id;

    try {
      setBusy(id, true);

      await api.post(`/registrations/${id}/check-out`);

      updateMessage(id, "Successfully checked out!");

      await fetchRegistrations();
    } catch (err: any) {
      updateMessage(
        id,
        err.response?.data?.message ||
          "Unable to check out."
      );
    } finally {
      setBusy(id, false);
    }
  };

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((registration) => {
      const workshop = registration.workshop;

      return (
        workshop?.title
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        workshop?.venue
          ?.toLowerCase()
          .includes(search.toLowerCase())
      );
    });
  }, [registrations, search]);

  const upcomingCount = registrations.filter(
    (registration) =>
      registration.workshop &&
      new Date(registration.workshop.date).getTime() >=
        new Date().setHours(0, 0, 0, 0)
  ).length;

  const checkedInCount = registrations.filter(
    (registration) =>
      registration.attendanceStatus === "checked_in"
  ).length;

  // Show the active workshop and prevent unnecessary check-in attempts.
  const activeRegistration = registrations.find(
    (registration) =>
      registration.status === "registered" &&
      registration.attendanceStatus === "checked_in"
  );
  const activeWorkshop = activeRegistration?.workshop;

  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      {/* HEADER */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0c101c]/95 px-6 py-5 backdrop-blur-xl">
        <div>
          <p className="text-sm text-gray-400">Student Portal</p>
          <h1 className="text-2xl font-bold">My Registrations</h1>
        </div>

        <button
          onClick={() => navigate("/student/dashboard")}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-gray-300 transition hover:border-violet-500"
        >
          <ArrowLeft size={17} />
          Dashboard
        </button>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-8 p-6">
        {/* INTRO */}
        <section>
          <p className="font-semibold tracking-wide text-cyan-400">
            YOUR WORKSHOP JOURNEY
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Manage your registrations.
          </h2>

          <p className="mt-2 text-gray-400">
            Check in, verify your presence and track your attendance.
          </p>
        </section>

        {/* STATS */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <StatCard
            title="Total Registrations"
            value={registrations.length}
            icon={<Ticket size={20} />}
          />

          <StatCard
            title="Upcoming Workshops"
            value={upcomingCount}
            icon={<CalendarDays size={20} />}
          />

          <StatCard
            title="Currently Checked In"
            value={checkedInCount}
            icon={<ShieldCheck size={20} />}
          />
        </section>

        {/* ACTIVE WORKSHOP NOTICE */}
        {activeWorkshop && (
          <section className="rounded-2xl border border-green-500/30 bg-green-500/10 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 shrink-0 text-green-400" size={22} />
              <div className="min-w-0">
                <p className="font-semibold text-green-300">
                  You are currently checked into a workshop
                </p>
                <p className="mt-1 text-sm text-gray-300">
                  Active workshop:{" "}
                  <span className="font-semibold text-white">
                    {activeWorkshop.title}
                  </span>
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Check out of this workshop before checking into another one.
                  You can still remain registered for multiple workshops.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* SEARCH AND REFRESH */}
        <section className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              size={19}
            />

            <input
              type="text"
              placeholder="Search workshops or venues..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#111827] py-4 pl-12 pr-4 text-center text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
            />
          </div>

          <button
            onClick={fetchRegistrations}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#111827] px-6 py-4 transition hover:border-violet-500 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* ERROR */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-400">
            <CircleAlert size={20} />
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-16 text-center">
            <RefreshCw
              className="mx-auto animate-spin text-violet-400"
              size={30}
            />
            <p className="mt-4 text-gray-400">
              Loading your registrations...
            </p>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-16 text-center">
            <Ticket
              className="mx-auto text-gray-500"
              size={45}
            />

            <h3 className="mt-5 text-xl font-bold">
              {search
                ? "No matching registrations"
                : "No registrations yet"}
            </h3>

            <p className="mt-2 text-gray-400">
              {search
                ? "Try searching with another workshop name or venue."
                : "Explore available workshops and register for your first event."}
            </p>

            <button
              onClick={() => navigate("/student/explore-workshops")}
              className="mt-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 font-semibold transition hover:opacity-90"
            >
              Explore Workshops
            </button>
          </div>
        ) : (
          /* REGISTRATION CARDS */
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {filteredRegistrations.map((registration) => {
              const workshop = registration.workshop;

              if (!workshop) return null;

              const attendancePercentage =
                getAttendancePercentage(registration);

              const totalDuration =
                getDurationSeconds(workshop);

              const verifiedSeconds =
                registration.totalVerifiedSeconds || 0;

              const isCheckedIn =
                registration.attendanceStatus === "checked_in";

              const isCheckedOut =
                registration.attendanceStatus === "checked_out";

              const isBusy = busyIds.includes(workshop._id);
              const isAnotherWorkshopActive =
                Boolean(activeWorkshop) &&
                activeWorkshop?._id !== workshop._id;

              const workshopStart = getWorkshopDateTime(
                workshop.date,
                workshop.startTime
              );

              const workshopEnd = getWorkshopDateTime(
                workshop.date,
                workshop.endTime
              );

              const now = Date.now();

              const checkInOpen =
                now >= workshopStart.getTime() - 15 * 60 * 1000 &&
                now <= workshopEnd.getTime();

              const attendanceEligible =
                attendancePercentage >= ATTENDANCE_THRESHOLD;

              return (
                <article
                  key={registration._id}
                  className="rounded-2xl border border-violet-500/30 bg-[#111827] p-6 transition hover:border-violet-400/60"
                >
                  {/* CARD HEADER */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-400">
                      WORKSHOP
                    </span>

                    <AttendanceBadge
                      status={registration.attendanceStatus}
                    />
                  </div>

                  <h3 className="mt-5 text-2xl font-bold">
                    {workshop.title}
                  </h3>

                  <p className="mt-2 text-sm text-gray-400">
                    {workshop.description}
                  </p>

                  <div className="my-5 border-t border-white/10" />

                  {/* WORKSHOP DETAILS */}
                  <div className="grid grid-cols-2 gap-6">
                    <Detail
                      icon={<CalendarDays size={19} />}
                      label="Date"
                      value={formatDate(workshop.date)}
                    />

                    <Detail
                      icon={<Clock3 size={19} />}
                      label="Time"
                      value={`${workshop.startTime} – ${workshop.endTime}`}
                    />

                    <Detail
                      icon={<MapPin size={19} />}
                      label="Venue"
                      value={workshop.venue}
                    />

                    <Detail
                      icon={<Users size={19} />}
                      label="Maximum Capacity"
                      value={`${workshop.capacity} students`}
                    />
                  </div>

                  {/* GEOFENCE */}
                  <div className="mt-6 flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
                    <div>
                      <p className="text-sm text-gray-400">
                        Geofence Radius
                      </p>

                      <p className="mt-1 font-semibold text-violet-300">
                        {workshop.radius} metres
                      </p>
                    </div>

                    <Navigation
                      className="text-violet-400"
                      size={22}
                    />
                  </div>

                  {/* ATTENDANCE TRACKER */}
                  <div className="mt-6 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Timer
                          size={19}
                          className="text-cyan-400"
                        />
                        <p className="font-semibold">
                          Verified Attendance
                        </p>
                      </div>

                      <span className="text-xl font-bold text-cyan-400">
                        {attendancePercentage}%
                      </span>
                    </div>

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-500"
                        style={{
                          width: `${attendancePercentage}%`,
                        }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-gray-400">
                      <span>
                        Verified: {formatDuration(verifiedSeconds)}
                      </span>

                      <span>
                        Total: {formatDuration(totalDuration)}
                      </span>
                    </div>

                    <div
                      className={`mt-4 flex items-center gap-2 text-sm font-semibold ${
                        attendanceEligible
                          ? "text-green-400"
                          : "text-amber-400"
                      }`}
                    >
                      {attendanceEligible ? (
                        <>
                          <CheckCircle2 size={17} />
                          Attendance eligibility reached
                        </>
                      ) : (
                        <>
                          <CircleAlert size={17} />
                          65% required for attendance eligibility
                        </>
                      )}
                    </div>
                  </div>

                  {/* CHECK-IN / CHECK-OUT */}
                  <div className="mt-5">
                    {isCheckedIn ? (
                      <button
                        onClick={() => handleCheckOut(registration)}
                        disabled={isBusy}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 py-3 font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isBusy ? (
                          <RefreshCw
                            size={18}
                            className="animate-spin"
                          />
                        ) : (
                          <LogOut size={18} />
                        )}

                        {isBusy ? "Processing..." : "Check Out"}
                      </button>
                    ) : isCheckedOut ? (
                      <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-center text-sm font-semibold text-green-400">
                        <CheckCircle2
                          size={20}
                          className="mx-auto mb-2"
                        />
                        Workshop session completed
                      </div>
                    ) : isAnotherWorkshopActive ? (
                      <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-center">
                        <p className="text-sm font-semibold text-amber-300">
                          Already checked into {activeWorkshop?.title}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Check out of your active workshop before checking in here.
                        </p>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleCheckIn(registration)}
                        disabled={isBusy || !checkInOpen}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isBusy ? (
                          <RefreshCw
                            size={18}
                            className="animate-spin"
                          />
                        ) : (
                          <LogIn size={18} />
                        )}

                        {isBusy
                          ? "Verifying Location..."
                          : checkInOpen
                            ? "GPS Check In"
                            : now < workshopStart.getTime() - 15 * 60 * 1000
                              ? "Check-in Not Open Yet"
                              : "Workshop Ended"}
                      </button>
                    )}
                  </div>

                  {/* STATUS MESSAGE */}
                  {messages[workshop._id] && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-gray-300">
                      <CircleAlert
                        size={17}
                        className="mt-0.5 shrink-0 text-cyan-400"
                      />

                      <p>{messages[workshop._id]}</p>
                    </div>
                  )}

                  {/* FOOTER */}
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <p className="text-xs text-gray-500">
                      Registered: {formatDate(registration.registeredAt)}
                    </p>

                    <button
                      onClick={() => openLocation(workshop)}
                      className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm transition hover:border-violet-500"
                    >
                      <MapPinned size={16} />
                      View Location
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* FOOTER */}
        <footer className="border-t border-white/10 py-5 text-center text-sm text-gray-500">
          GeoAttend © 2026 — Smart Attendance. Verified Presence.
        </footer>
      </main>
    </div>
  );
}

/* REUSABLE COMPONENTS */

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111827] p-6">
      <div className="flex items-center justify-between">
        <p className="text-gray-400">{title}</p>

        <div className="rounded-xl bg-cyan-400/10 p-2 text-cyan-400">
          {icon}
        </div>
      </div>

      <h3 className="mt-5 text-4xl font-bold">
        {String(value).padStart(2, "0")}
      </h3>
    </div>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-400">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-sm text-gray-500">{label}</p>

        <p className="mt-1 break-words font-semibold text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

function AttendanceBadge({
  status,
}: {
  status: AttendanceStatus;
}) {
  if (status === "checked_in") {
    return (
      <span className="flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
        <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
        Checked In
      </span>
    );
  }

  if (status === "checked_out") {
    return (
      <span className="flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
        <CheckCircle2 size={14} />
        Checked Out
      </span>
    );
  }

  return (
    <span className="flex items-center gap-2 rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-400">
      <Ticket size={14} />
      Registered
    </span>
  );
}