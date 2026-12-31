import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  Search,
  RefreshCw,
  Plus,
  ArrowUpRight,
  CalendarCheck,
  CircleAlert,
  X,
  Download,
  UserCheck,
  Timer,
  Mail,
  CheckCircle2,
  XCircle,
  ClipboardList,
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
  eventStatus?: "scheduled" | "active" | "ended";
  attendanceFinalized?: boolean;
  endedAt?: string | null;
};

type WorkshopStatus = "Upcoming" | "Ongoing" | "Completed";

type Student = {
  _id?: string;
  name?: string;
  email?: string;
  department?: string;
};

type Participant = {
  _id: string;
  student: Student | string;
  registeredAt?: string;
  attendanceStatus?: "not_checked_in" | "checked_in" | "checked_out";
  checkInAt?: string;
  checkOutAt?: string;
  totalVerifiedSeconds?: number;
  attendancePercentage?: number;
  finalAttendance?: "pending" | "present" | "absent";
  attendanceFinalizedAt?: string;
};

type ParticipantsResponse = {
  workshop: {
    id: string;
    title: string;
    capacity: number;
  };
  count: number;
  participants: Participant[];
};

type WorkshopsResponse = {
  count: number;
  workshops: Workshop[];
};

const ATTENDANCE_THRESHOLD = 65;

const getWorkshopStatus = (workshop: Workshop): WorkshopStatus => {
  // The backend lifecycle is authoritative; use local time only as a fallback.
  if (workshop.eventStatus === "scheduled") return "Upcoming";
  if (workshop.eventStatus === "active") return "Ongoing";
  if (workshop.eventStatus === "ended" || workshop.attendanceFinalized) {
    return "Completed";
  }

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

const getWorkshopDuration = (workshop: Workshop): number => {
  const [startHour, startMinute] = workshop.startTime.split(":").map(Number);
  const [endHour, endMinute] = workshop.endTime.split(":").map(Number);

  let duration =
    endHour * 60 + endMinute - (startHour * 60 + startMinute);

  // Handle workshops crossing midnight.
  if (duration < 0) duration += 24 * 60;

  return duration * 60;
};

const getAttendancePercentage = (
  participant: Participant,
  workshop: Workshop
): number => {
  if (
    workshop.attendanceFinalized &&
    typeof participant.attendancePercentage === "number"
  ) {
    return Math.min(100, Math.max(0, participant.attendancePercentage));
  }

  const duration = getWorkshopDuration(workshop);

  if (duration <= 0) return 0;

  const verified = participant.totalVerifiedSeconds ?? 0;

  return Math.min(100, Math.round((verified / duration) * 100));
};

const getAttendanceResult = (
  participant: Participant,
  workshop: Workshop
): "Present" | "Absent" | "Pending" => {
  if (participant.finalAttendance === "present") return "Present";
  if (participant.finalAttendance === "absent") return "Absent";

  const percentage = getAttendancePercentage(participant, workshop);
  const status = getWorkshopStatus(workshop);

  if (status !== "Completed" || !workshop.attendanceFinalized) {
    return "Pending";
  }

  return percentage >= ATTENDANCE_THRESHOLD ? "Present" : "Absent";
};

const formatDate = (value: string) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const formatTime = (value?: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const formatDuration = (seconds = 0) => {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }

  return `${remainingSeconds}s`;
};

const statusStyles: Record<WorkshopStatus, string> = {
  Upcoming: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
  Ongoing: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  Completed: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

export default function MyWorkshops() {
  const navigate = useNavigate();

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "All" | WorkshopStatus
  >("All");

  const [selectedWorkshop, setSelectedWorkshop] =
    useState<Workshop | null>(null);

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [participantLoading, setParticipantLoading] = useState(false);
  const [participantError, setParticipantError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [endingWorkshopId, setEndingWorkshopId] = useState<string | null>(null);
  const [endWorkshopError, setEndWorkshopError] = useState("");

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
          "Unable to load your workshops. Please try refreshing."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchParticipants = useCallback(
    async (workshopId: string, showLoading = true) => {
      try {
        if (showLoading) setParticipantLoading(true);

        setParticipantError("");

        const response = await api.get<ParticipantsResponse>(
          `/registrations/workshop/${workshopId}`
        );

        setParticipants(response.data.participants ?? []);
        setLastUpdated(new Date());
      } catch (err: any) {
        setParticipantError(
          err?.response?.data?.message ||
            "Unable to load workshop participants."
        );
      } finally {
        setParticipantLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchWorkshops();
  }, [fetchWorkshops]);

  // Refresh participant information every 30 seconds.
  useEffect(() => {
    if (!selectedWorkshop) return;

    const workshopId = selectedWorkshop._id;

    void fetchParticipants(workshopId);

    const interval = window.setInterval(() => {
      void fetchParticipants(workshopId, false);
    }, 30000);

    return () => window.clearInterval(interval);
  }, [selectedWorkshop, fetchParticipants]);

  const handleEndWorkshop = async (workshop: Workshop) => {
    if (workshop.eventStatus !== "active") {
      window.alert("Only an active workshop can be ended manually.");
      return;
    }

    const confirmed = window.confirm(
      `End "${workshop.title}" now? Attendance will be finalized and students will no longer be able to check in or verify their presence. This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setEndingWorkshopId(workshop._id);
      setEndWorkshopError("");

      await api.patch(`/workshops/${workshop._id}/end`);

      if (selectedWorkshop?._id === workshop._id) {
        setSelectedWorkshop({
          ...selectedWorkshop,
          eventStatus: "ended",
          attendanceFinalized: true,
        });
      }

      await fetchWorkshops();

      if (selectedWorkshop?._id === workshop._id) {
        await fetchParticipants(workshop._id);
      }

      window.alert("Workshop ended. Attendance has been finalized.");
    } catch (err: any) {
      setEndWorkshopError(
        err?.response?.data?.message ||
          "Unable to end this workshop. Please try again."
      );
    } finally {
      setEndingWorkshopId(null);
    }
  };

  const openAttendance = (workshop: Workshop) => {
    setSelectedWorkshop(workshop);
    setParticipants([]);
    setParticipantError("");
    setLastUpdated(null);
  };

  const closeAttendance = () => {
    setSelectedWorkshop(null);
    setParticipants([]);
    setParticipantError("");
  };

  const filteredWorkshops = useMemo(() => {
    const query = search.trim().toLowerCase();

    return workshops.filter((workshop) => {
      const status = getWorkshopStatus(workshop);

      const matchesFilter =
        activeFilter === "All" || status === activeFilter;

      const matchesSearch =
        !query ||
        workshop.title?.toLowerCase().includes(query) ||
        workshop.venue?.toLowerCase().includes(query) ||
        workshop.description?.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [workshops, search, activeFilter]);

  const counts = useMemo(
    () => ({
      All: workshops.length,
      Upcoming: workshops.filter(
        (item) => getWorkshopStatus(item) === "Upcoming"
      ).length,
      Ongoing: workshops.filter(
        (item) => getWorkshopStatus(item) === "Ongoing"
      ).length,
      Completed: workshops.filter(
        (item) => getWorkshopStatus(item) === "Completed"
      ).length,
    }),
    [workshops]
  );

  const attendanceSummary = useMemo(() => {
    if (!selectedWorkshop) {
      return { present: 0, absent: 0, pending: 0 };
    }

    return participants.reduce(
      (summary, participant) => {
        const result = getAttendanceResult(
          participant,
          selectedWorkshop
        );

        summary[result.toLowerCase() as "present" | "absent" | "pending"]++;

        return summary;
      },
      { present: 0, absent: 0, pending: 0 }
    );
  }, [participants, selectedWorkshop]);

  const exportCSV = () => {
    if (!selectedWorkshop) return;

    const headers = [
      "Student Name",
      "Email",
      "Department",
      "Registration Date",
      "Check In",
      "Check Out",
      "Verified Duration (Seconds)",
      "Attendance Percentage",
      "Attendance Result",
    ];

    const rows = participants.map((participant) => {
      const student =
        typeof participant.student === "object"
          ? participant.student
          : {};

      return [
        student.name ?? "Unknown",
        student.email ?? "",
        student.department ?? "",
        participant.registeredAt
          ? formatTime(participant.registeredAt)
          : "",
        participant.checkInAt
          ? formatTime(participant.checkInAt)
          : "",
        participant.checkOutAt
          ? formatTime(participant.checkOutAt)
          : "",
        participant.totalVerifiedSeconds ?? 0,
        `${getAttendancePercentage(participant, selectedWorkshop)}%`,
        getAttendanceResult(participant, selectedWorkshop),
      ];
    });

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${selectedWorkshop.title.replace(
      /[^a-z0-9]/gi,
      "_"
    )}_attendance.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#080B12] text-white">
      <header className="border-b border-white/[0.08] bg-[#0B101B]">
        <div className="flex w-full items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <div>
            <p className="text-sm font-medium text-slate-400">
              Organizer Portal
            </p>

            <h1 className="mt-1 font-heading text-2xl font-bold">
              My Workshops
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate("/organizer/dashboard")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111827] px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-violet-500/60 hover:text-white"
            >
              <ArrowUpRight size={17} className="rotate-[-135deg]" />
              Back to Dashboard
            </button>

            <button
              onClick={() => navigate("/organizer/create-workshop")}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Plus size={18} />
              Create Workshop
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-5 py-9 sm:px-8 lg:px-12 xl:px-16">
        <section className="mb-9 flex flex-col justify-between gap-5 border-b border-white/[0.07] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-400">
              Workshop Management
            </p>

            <h2 className="mt-3 font-heading text-3xl font-bold sm:text-4xl">
              Manage your workshops
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
              View your created workshops and monitor registrations,
              verified attendance and geofence settings.
            </p>
          </div>

          <button
            onClick={() => void fetchWorkshops()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-700 bg-[#111827] px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-violet-500/60 disabled:opacity-50 md:self-auto"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(
            [
              ["All Workshops", counts.All, "text-white"],
              ["Upcoming", counts.Upcoming, "text-cyan-300"],
              ["Ongoing", counts.Ongoing, "text-emerald-300"],
              ["Completed", counts.Completed, "text-slate-300"],
            ] as const
          ).map(([label, value, color]) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-xl shadow-black/10"
            >
              <p className="text-sm text-slate-400">{label}</p>

              <p
                className={`mt-3 font-heading text-3xl font-bold ${color}`}
              >
                {value}
              </p>
            </div>
          ))}
        </section>

        <section className="mb-7 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by workshop or venue..."
              className="h-12 w-full rounded-xl border border-slate-700 bg-[#0B1220] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(["All", "Upcoming", "Ongoing", "Completed"] as const).map(
              (filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                    activeFilter === filter
                      ? "bg-violet-600 text-white shadow-lg shadow-violet-950/30"
                      : "border border-slate-700 bg-[#0B1220] text-slate-400 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  {filter}

                  <span className="ml-2 text-xs opacity-70">
                    {counts[filter]}
                  </span>
                </button>
              )
            )}
          </div>
        </section>

        {(error || endWorkshopError) && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.08] p-4 text-sm text-rose-300">
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
            <span>{error || endWorkshopError}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111827]"
              />
            ))}
          </div>
        ) : filteredWorkshops.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-700 bg-[#111827]/70 px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
              <CalendarCheck size={30} />
            </div>

            <h3 className="mt-5 text-xl font-semibold">
              {workshops.length === 0
                ? "No workshops created yet"
                : "No matching workshops"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              {workshops.length === 0
                ? "Create your first workshop to start managing registrations and location-based attendance."
                : "Try changing your search text or selecting a different status filter."}
            </p>

            {workshops.length === 0 && (
              <button
                onClick={() => navigate("/organizer/create-workshop")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500"
              >
                <Plus size={17} />
                Create your first workshop
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {filteredWorkshops.map((workshop) => {
              const status = getWorkshopStatus(workshop);

              return (
                <article
                  key={workshop._id}
                  className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#111827] shadow-xl shadow-black/10 transition hover:-translate-y-1 hover:border-violet-500/40"
                >
                  <div className="flex flex-col gap-4 border-b border-white/[0.06] p-6 sm:flex-row sm:items-start sm:justify-between sm:p-7">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-400">
                        Workshop
                      </p>

                      <h3 className="mt-2 break-words font-heading text-xl font-bold sm:text-2xl">
                        {workshop.title}
                      </h3>
                    </div>

                    <span
                      className={`w-fit shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyles[status]}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="space-y-5 p-6 sm:p-7">
                    <p className="line-clamp-2 min-h-10 text-sm leading-6 text-slate-400">
                      {workshop.description}
                    </p>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                          <CalendarDays size={18} />
                        </span>

                        <div>
                          <p className="text-xs text-slate-500">Date</p>
                          <p className="mt-1 font-medium">
                            {formatDate(workshop.date)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-violet-300">
                          <Clock3 size={18} />
                        </span>

                        <div>
                          <p className="text-xs text-slate-500">Time</p>
                          <p className="mt-1 font-medium">
                            {workshop.startTime} – {workshop.endTime}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-sm text-slate-300 sm:col-span-2">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                          <MapPin size={18} />
                        </span>

                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">Venue</p>
                          <p className="mt-1 break-words font-medium">
                            {workshop.venue}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-5">
                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={15} />
                          Capacity: {workshop.capacity}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={15} />
                          Radius: {workshop.radius}m
                        </span>
                      </div>

                      <button
                        onClick={() =>
                          window.open(
                            `https://www.openstreetmap.org/?mlat=${workshop.latitude}&mlon=${workshop.longitude}#map=17/${workshop.latitude}/${workshop.longitude}`,
                            "_blank",
                            "noopener,noreferrer"
                          )
                        }
                        className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
                      >
                        View location
                        <ArrowUpRight size={16} />
                      </button>
                    </div>

                    {workshop.attendanceFinalized && (
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-xs font-medium text-emerald-300">
                        <CheckCircle2 size={15} />
                        Attendance finalized
                        {workshop.endedAt
                          ? ` · ${formatTime(workshop.endedAt)}`
                          : ""}
                      </div>
                    )}

                    {workshop.eventStatus === "active" && (
                      <button
                        onClick={() => void handleEndWorkshop(workshop)}
                        disabled={endingWorkshopId === workshop._id}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-300 transition hover:border-rose-400/60 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XCircle size={17} />
                        {endingWorkshopId === workshop._id
                          ? "Ending Workshop..."
                          : "End Event & Finalize Attendance"}
                      </button>
                    )}

                    <button
                      onClick={() => openAttendance(workshop)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-300 transition hover:border-violet-400/60 hover:bg-violet-500/20"
                    >
                      <ClipboardList size={17} />
                      View Participants & Attendance
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* ATTENDANCE MODAL */}
      {selectedWorkshop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto max-h-[95vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-slate-700 bg-[#0B101B] shadow-2xl shadow-black/50">
            {/* Modal header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/10 bg-[#0B101B] p-5 sm:p-7">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-400">
                  Attendance Management
                </p>

                <h2 className="mt-2 break-words text-xl font-bold sm:text-2xl">
                  {selectedWorkshop.title}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  Attendance eligibility: {ATTENDANCE_THRESHOLD}% verified
                  presence · {selectedWorkshop.attendanceFinalized
                    ? "Finalized"
                    : "Not finalized"}
                </p>
              </div>

              <button
                onClick={closeAttendance}
                className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              {/* Summary cards */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-700 bg-[#111827] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">Registered</p>
                    <Users size={18} className="text-violet-300" />
                  </div>

                  <p className="mt-3 text-2xl font-bold">
                    {participants.length}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">Present</p>
                    <CheckCircle2 size={18} className="text-emerald-400" />
                  </div>

                  <p className="mt-3 text-2xl font-bold text-emerald-300">
                    {attendanceSummary.present}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">Absent</p>
                    <XCircle size={18} className="text-rose-400" />
                  </div>

                  <p className="mt-3 text-2xl font-bold text-rose-300">
                    {attendanceSummary.absent}
                  </p>
                </div>

                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">Pending</p>
                    <Timer size={18} className="text-cyan-400" />
                  </div>

                  <p className="mt-3 text-2xl font-bold text-cyan-300">
                    {attendanceSummary.pending}
                  </p>
                </div>
              </div>

              {/* Toolbar */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold">Registered Participants</h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {lastUpdated
                      ? `Last updated: ${lastUpdated.toLocaleTimeString(
                          "en-IN"
                        )} · Auto-refreshes every 30 seconds`
                      : "Loading attendance information..."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      void fetchParticipants(selectedWorkshop._id)
                    }
                    disabled={participantLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#111827] px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-violet-500/50 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={15}
                      className={
                        participantLoading ? "animate-spin" : ""
                      }
                    />
                    Refresh
                  </button>

                  <button
                    onClick={exportCSV}
                    disabled={participants.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download size={15} />
                    Export CSV
                  </button>
                </div>
              </div>

              {participantError && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.08] p-4 text-sm text-rose-300">
                  <CircleAlert size={18} className="shrink-0" />
                  {participantError}
                </div>
              )}

              {/* Participants table */}
              {participantLoading && participants.length === 0 ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-20 animate-pulse rounded-xl bg-[#111827]"
                    />
                  ))}
                </div>
              ) : participants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-700 bg-[#111827]/60 px-5 py-14 text-center">
                  <Users
                    size={32}
                    className="mx-auto text-slate-500"
                  />

                  <h3 className="mt-4 font-semibold">
                    No participants registered
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Students who register for this workshop will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-700">
                  <table className="w-full min-w-[950px] text-left text-sm">
                    <thead className="bg-[#111827] text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-4 py-4">Student</th>
                        <th className="px-4 py-4">Check In</th>
                        <th className="px-4 py-4">Check Out</th>
                        <th className="px-4 py-4">Verified Time</th>
                        <th className="px-4 py-4">Attendance</th>
                        <th className="px-4 py-4">Result</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800">
                      {participants.map((participant) => {
                        const student =
                          typeof participant.student === "object"
                            ? participant.student
                            : {};

                        const percentage = getAttendancePercentage(
                          participant,
                          selectedWorkshop
                        );

                        const result = getAttendanceResult(
                          participant,
                          selectedWorkshop
                        );

                        return (
                          <tr
                            key={participant._id}
                            className="transition hover:bg-white/[0.025]"
                          >
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                                  <UserCheck size={18} />
                                </div>

                                <div>
                                  <p className="font-semibold text-white">
                                    {student.name ?? "Unknown Student"}
                                  </p>

                                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                    <Mail size={12} />
                                    {student.email ?? "No email"}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {student.department ?? "Department unavailable"}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-4 text-slate-300">
                              {formatTime(participant.checkInAt)}
                            </td>

                            <td className="px-4 py-4 text-slate-300">
                              {formatTime(participant.checkOutAt)}
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-semibold text-cyan-300">
                                {formatDuration(
                                  participant.totalVerifiedSeconds ?? 0
                                )}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Verified presence
                              </p>
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-700">
                                  <div
                                    className={`h-full rounded-full ${
                                      percentage >= ATTENDANCE_THRESHOLD
                                        ? "bg-emerald-400"
                                        : "bg-violet-400"
                                    }`}
                                    style={{
                                      width: `${percentage}%`,
                                    }}
                                  />
                                </div>

                                <span className="font-semibold text-white">
                                  {percentage}%
                                </span>
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                  result === "Present"
                                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                                    : result === "Absent"
                                    ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                                    : "border-cyan-500/20 bg-cyan-500/10 text-cyan-300"
                                }`}
                              >
                                {result === "Present" ? (
                                  <CheckCircle2 size={13} />
                                ) : result === "Absent" ? (
                                  <XCircle size={13} />
                                ) : (
                                  <Timer size={13} />
                                )}

                                {result}
                              </span>

                              {participant.attendanceStatus && (
                                <p className="mt-2 text-xs text-slate-500">
                                  {participant.attendanceStatus.replace(
                                    /_/g,
                                    " "
                                  )}
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-start gap-3 rounded-xl border border-cyan-500/15 bg-cyan-500/[0.05] p-4">
                <Timer
                  size={18}
                  className="mt-0.5 shrink-0 text-cyan-300"
                />

                <p className="text-xs leading-5 text-slate-400">
                  Attendance is calculated using verified presence time
                  divided by the actual workshop duration. Students qualify
                  as Present after reaching{" "}
                  <span className="font-semibold text-cyan-300">
                    {ATTENDANCE_THRESHOLD}%
                  </span>
                  . Results remain Pending until the organizer ends the event
                  or the scheduled end time is reached and attendance is
                  finalized.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}