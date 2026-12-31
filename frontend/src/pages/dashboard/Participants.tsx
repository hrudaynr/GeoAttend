import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ArrowLeft,
  Download,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Timer,
  MapPin,
  Radio,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

type Workshop = {
  _id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
};

type Student = {
  name?: string;
  email?: string;
  department?: string;
};

type Participant = {
  _id: string;
  student: Student | string;
  registeredAt?: string;
  checkInAt?: string;
  checkOutAt?: string;
  totalVerifiedSeconds?: number;
  attendanceStatus?: string;

  // Latest GPS monitoring data returned by the backend
  lastKnownLatitude?: number | null;
  lastKnownLongitude?: number | null;
  lastLocationVerifiedAt?: string | null;
  lastKnownDistanceMeters?: number | null;
  lastGpsAccuracyMeters?: number | null;
  geofenceStatus?: "inside" | "outside" | "unknown";
};

const GPS_STALE_AFTER_SECONDS = 90;

export default function Participants() {
  const navigate = useNavigate();

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  const threshold = 65;

  useEffect(() => {
    const loadWorkshops = async () => {
      try {
        const response = await api.get("/workshops/my-workshops");
        const list = response.data.workshops ?? [];

        setWorkshops(list);

        if (list.length > 0) {
          setSelectedId(list[0]._id);
        }
      } catch (err: any) {
        setError(
          err.response?.data?.message || "Unable to load workshops."
        );
      }
    };

    void loadWorkshops();
  }, []);

  const loadParticipants = useCallback(async () => {
    if (!selectedId) return;

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/registrations/workshop/${selectedId}`
      );

      setParticipants(response.data.participants ?? []);
      setLastRefreshedAt(new Date());
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load participants."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setParticipants([]);
      return;
    }

    void loadParticipants();

    const interval = window.setInterval(() => {
      void loadParticipants();
    }, 10000);

    return () => window.clearInterval(interval);
  }, [selectedId, loadParticipants]);

  const selectedWorkshop = workshops.find(
    (workshop) => workshop._id === selectedId
  );

  const getDuration = () => {
    if (!selectedWorkshop) return 0;

    const [sh, sm] = selectedWorkshop.startTime.split(":").map(Number);
    const [eh, em] = selectedWorkshop.endTime.split(":").map(Number);

    let minutes = eh * 60 + em - (sh * 60 + sm);

    if (minutes < 0) minutes += 1440;

    return minutes * 60;
  };

  const getPercentage = (participant: Participant) => {
    const duration = getDuration();

    if (!duration) return 0;

    return Math.min(
      100,
      Math.round(
        ((participant.totalVerifiedSeconds ?? 0) / duration) * 100
      )
    );
  };

  const getResult = (participant: Participant) => {
    if (!selectedWorkshop) return "Pending";

    const end = new Date(
      `${String(selectedWorkshop.date).slice(0, 10)}T${selectedWorkshop.endTime}:00`
    );

    if (new Date() <= end) return "Pending";

    return getPercentage(participant) >= threshold
      ? "Present"
      : "Absent";
  };

  const formatDuration = (seconds = 0) => {
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;

    return `${minutes}m ${seconds % 60}s`;
  };

  const formatTime = (value?: string | null) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getGpsState = (participant: Participant) => {
    if (!participant.lastLocationVerifiedAt) return "Not verified";

    const verifiedAt = new Date(participant.lastLocationVerifiedAt).getTime();
    const ageSeconds = (Date.now() - verifiedAt) / 1000;

    if (!Number.isFinite(verifiedAt) || ageSeconds > GPS_STALE_AFTER_SECONDS) {
      return "Not verified";
    }

    if (participant.geofenceStatus === "inside") return "Inside";
    if (participant.geofenceStatus === "outside") return "Outside";

    return "Unknown";
  };

  const formatDistance = (distance?: number | null) => {
    if (distance === null || distance === undefined || !Number.isFinite(distance)) {
      return "—";
    }

    return `${Math.round(distance)} m`;
  };

  const filteredParticipants = participants.filter((participant) => {
    const student =
      typeof participant.student === "object"
        ? participant.student
        : {};

    const query = search.toLowerCase();

    return (
      (student.name ?? "").toLowerCase().includes(query) ||
      (student.email ?? "").toLowerCase().includes(query) ||
      (student.department ?? "").toLowerCase().includes(query)
    );
  });

  const presentCount = participants.filter(
    (p) => getResult(p) === "Present"
  ).length;

  const absentCount = participants.filter(
    (p) => getResult(p) === "Absent"
  ).length;

  const pendingCount = participants.filter(
    (p) => getResult(p) === "Pending"
  ).length;

  const insideCount = participants.filter(
    (p) => getGpsState(p) === "Inside"
  ).length;

  const outsideCount = participants.filter(
    (p) => getGpsState(p) === "Outside"
  ).length;

  const notVerifiedCount = participants.filter(
    (p) => getGpsState(p) === "Not verified"
  ).length;

  const exportCSV = () => {
    const rows = [
      [
        "Student Name",
        "Email",
        "Department",
        "Check In",
        "Check Out",
        "Verified Seconds",
        "Attendance Percentage",
        "Attendance Result",
        "Geofence Status",
        "Distance From Venue (m)",
        "Last GPS Verification",
        "GPS Accuracy (m)",
        "Latitude",
        "Longitude",
      ],
      ...participants.map((p) => {
        const student =
          typeof p.student === "object" ? p.student : {};

        return [
          student.name ?? "",
          student.email ?? "",
          student.department ?? "",
          p.checkInAt ?? "",
          p.checkOutAt ?? "",
          p.totalVerifiedSeconds ?? 0,
          `${getPercentage(p)}%`,
          getResult(p),
          getGpsState(p),
          p.lastKnownDistanceMeters ?? "",
          p.lastLocationVerifiedAt ?? "",
          p.lastGpsAccuracyMeters ?? "",
          p.lastKnownLatitude ?? "",
          p.lastKnownLongitude ?? "",
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "GeoAttend_Participants.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      label: "Total Registered",
      value: participants.length,
      color: "text-white",
      icon: Users,
    },
    {
      label: "Present",
      value: presentCount,
      color: "text-emerald-400",
      icon: CheckCircle2,
    },
    {
      label: "Absent",
      value: absentCount,
      color: "text-rose-400",
      icon: XCircle,
    },
    {
      label: "Pending",
      value: pendingCount,
      color: "text-cyan-400",
      icon: Timer,
    },
  ];

  return (
    <div className="min-h-screen bg-[#080B12] px-5 py-8 text-white sm:px-8 lg:px-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate("/organizer/my-workshops")}
            className="mb-4 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to My Workshops
          </button>

          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
            Organizer Portal
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Live Attendance Monitor
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor participant registrations, verified attendance and latest GPS status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastRefreshedAt && (
            <span className="hidden text-xs text-slate-500 sm:block">
              Updated {formatTime(lastRefreshedAt.toISOString())}
            </span>
          )}
          <button
            onClick={() => void loadParticipants()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111827] px-4 py-3 text-sm hover:border-violet-500 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Workshop selector */}
      <div className="mb-7 rounded-2xl border border-slate-800 bg-[#111827] p-5">
        <label className="mb-3 block text-sm text-slate-400">
          Select Workshop
        </label>

        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-[#080B12] p-4 text-white outline-none focus:border-violet-500"
        >
          {workshops.length === 0 && (
            <option value="">No workshops available</option>
          )}
          {workshops.map((workshop) => (
            <option key={workshop._id} value={workshop._id}>
              {workshop.title}
            </option>
          ))}
        </select>
      </div>

      {/* Attendance summary */}
      <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-800 bg-[#111827] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{item.label}</p>
                <Icon size={19} className={item.color} />
              </div>

              <p className={`mt-4 text-3xl font-bold ${item.color}`}>
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Live GPS summary */}
      <div className="mb-7 rounded-2xl border border-slate-800 bg-[#111827] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Radio size={18} className="text-cyan-400" />
          <h2 className="font-semibold">Live Geofence Monitoring</h2>
          <span className="ml-auto rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300">
            Refreshes every 10 seconds
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
            <p className="text-sm text-slate-400">Inside Geofence</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">
              {insideCount}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-4">
            <p className="text-sm text-slate-400">Outside Geofence</p>
            <p className="mt-2 text-2xl font-bold text-rose-400">
              {outsideCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-800/30 p-4">
            <p className="text-sm text-slate-400">Not Recently Verified</p>
            <p className="mt-2 text-2xl font-bold text-slate-300">
              {notVerifiedCount}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          A GPS status is marked as not recently verified when its last successful GPS update is older than 90 seconds.
        </p>
      </div>

      {/* Search and export */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students..."
            className="w-full rounded-xl border border-slate-700 bg-[#111827] py-3 pl-11 pr-4 text-sm outline-none focus:border-violet-500"
          />
        </div>

        <button
          onClick={exportCSV}
          disabled={participants.length === 0}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-40"
        >
          <Download size={17} />
          Export CSV
        </button>
      </div>

      {selectedWorkshop && (
        <div className="mb-5 flex items-center gap-3 text-sm text-slate-400">
          <CalendarDays size={17} className="text-cyan-400" />
          {selectedWorkshop.title}
          <span>•</span>
          {selectedWorkshop.date}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Participants table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#111827]">
        <table className="w-full min-w-[1450px] text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#0D1422] text-xs uppercase text-slate-400">
            <tr>
              <th className="p-5">Student</th>
              <th className="p-5">Department</th>
              <th className="p-5">Check In</th>
              <th className="p-5">Check Out</th>
              <th className="p-5">Verified Time</th>
              <th className="p-5">Attendance</th>
              <th className="p-5">Geofence</th>
              <th className="p-5">Distance</th>
              <th className="p-5">Last GPS Update</th>
              <th className="p-5">Result</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800">
            {loading && participants.length === 0 ? (
              <tr>
                <td colSpan={10} className="p-10 text-center text-slate-400">
                  Loading participants...
                </td>
              </tr>
            ) : filteredParticipants.length === 0 ? (
              <tr>
                <td colSpan={10} className="p-10 text-center text-slate-400">
                  No participants found.
                </td>
              </tr>
            ) : (
              filteredParticipants.map((participant) => {
                const student =
                  typeof participant.student === "object"
                    ? participant.student
                    : {};

                const percentage = getPercentage(participant);
                const result = getResult(participant);
                const gpsState = getGpsState(participant);

                return (
                  <tr key={participant._id} className="hover:bg-white/[0.025]">
                    <td className="p-5">
                      <p className="font-semibold">
                        {student.name ?? "Unknown"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {student.email ?? "No email"}
                      </p>
                    </td>

                    <td className="p-5 text-slate-400">
                      {student.department ?? "—"}
                    </td>

                    <td className="p-5 text-slate-300">
                      {formatTime(participant.checkInAt)}
                    </td>

                    <td className="p-5 text-slate-300">
                      {formatTime(participant.checkOutAt)}
                    </td>

                    <td className="p-5 font-medium text-cyan-300">
                      {formatDuration(participant.totalVerifiedSeconds)}
                    </td>

                    <td className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-700">
                          <div
                            className="h-full rounded-full bg-violet-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        {percentage}%
                      </div>
                    </td>

                    <td className="p-5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                          gpsState === "Inside"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : gpsState === "Outside"
                            ? "bg-rose-500/10 text-rose-400"
                            : "bg-slate-700/60 text-slate-300"
                        }`}
                      >
                        <MapPin size={13} />
                        {gpsState}
                      </span>
                    </td>

                    <td className="p-5 text-slate-300">
                      {formatDistance(participant.lastKnownDistanceMeters)}
                    </td>

                    <td className="p-5 text-slate-400">
                      {formatTime(participant.lastLocationVerifiedAt)}
                      {participant.lastGpsAccuracyMeters != null && (
                        <p className="mt-1 text-xs text-slate-500">
                          Accuracy ±{Math.round(participant.lastGpsAccuracyMeters)}m
                        </p>
                      )}
                    </td>

                    <td className="p-5">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          result === "Present"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : result === "Absent"
                            ? "bg-rose-500/10 text-rose-400"
                            : "bg-cyan-500/10 text-cyan-400"
                        }`}
                      >
                        {result}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-5 text-xs text-slate-500">
        Attendance eligibility: {threshold}% verified presence. GPS status is based on the latest location reported by the student's device; it is not a continuous live location feed.
      </p>
    </div>
  );
}
