import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Download, RefreshCw, Search, CalendarDays, Users,
  CheckCircle2, XCircle, Clock3, ClipboardList, FileSpreadsheet,
  TrendingUp, Filter,
} from "lucide-react";
import api from "../../services/api";

type Workshop = {
  _id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  eventStatus?: "scheduled" | "active" | "ended";
  attendanceFinalized?: boolean;
};

type Student = {
  name?: string;
  usn?: string;
  email?: string;
  department?: string;
};

type Participant = {
  _id: string;
  student: Student | string;
  checkInAt?: string;
  checkOutAt?: string;
  totalVerifiedSeconds?: number;
  attendancePercentage?: number;
  finalAttendance?: "pending" | "present" | "absent";
  attendanceFinalizedAt?: string;
  manualAttendance?: {
    status: "present" | "absent";
    reason: string;
    markedBy?: string;
    markedAt?: string;
  };
  attendanceHistory?: {
    from: "pending" | "present" | "absent";
    to: "present" | "absent";
    reason: string;
    changedBy?: string;
    changedAt?: string;
  }[];
};

const THRESHOLD = 65;

export default function AttendanceReports() {
  const navigate = useNavigate();

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("all");
  const [loadingWorkshops, setLoadingWorkshops] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [error, setError] = useState("");
  const [manualSavingId, setManualSavingId] = useState("");

  const selectedWorkshop = workshops.find((w) => w._id === selectedId);

  const loadWorkshops = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/workshops/my-workshops");
      const list: Workshop[] = response.data.workshops ?? [];

      setWorkshops(list);

      setSelectedId((current) =>
        current && list.some((w) => w._id === current)
          ? current
          : list[0]?._id ?? ""
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load your workshops."
      );
    } finally {
      setLoadingWorkshops(false);
    }
  }, []);

  const loadParticipants = useCallback(async () => {
    if (!selectedId) {
      setParticipants([]);
      return;
    }

    try {
      setLoadingParticipants(true);
      setError("");

      const response = await api.get(
        `/registrations/workshop/${selectedId}`
      );

      setParticipants(response.data.participants ?? []);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load attendance records."
      );

      setParticipants([]);
    } finally {
      setLoadingParticipants(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void loadWorkshops();
  }, [loadWorkshops]);

  useEffect(() => {
    void loadParticipants();
  }, [loadParticipants]);

  const isFinalized = Boolean(
    selectedWorkshop?.attendanceFinalized ||
    selectedWorkshop?.eventStatus === "ended"
  );

  const getPercentage = (p: Participant) => {
    if (
      typeof p.attendancePercentage === "number" &&
      isFinalized
    ) {
      return Math.max(
        0,
        Math.min(100, Math.round(p.attendancePercentage))
      );
    }

    const [sh, sm] = (selectedWorkshop?.startTime ?? "0:0")
      .split(":")
      .map(Number);

    const [eh, em] = (selectedWorkshop?.endTime ?? "0:0")
      .split(":")
      .map(Number);

    let duration = eh * 60 + em - (sh * 60 + sm);

    if (duration < 0) duration += 1440;
    if (!duration) return 0;

    return Math.min(
      100,
      Math.round(
        ((p.totalVerifiedSeconds ?? 0) / (duration * 60)) * 100
      )
    );
  };

  const getResult = (
    p: Participant
  ): "Present" | "Absent" | "Pending" => {
    // A valid organizer override takes precedence over GPS-derived attendance.
    if (p.manualAttendance?.status === "present") return "Present";
    if (p.manualAttendance?.status === "absent") return "Absent";

    if (!isFinalized) return "Pending";

    if (p.finalAttendance) {
      if (p.finalAttendance === "present") return "Present";
      if (p.finalAttendance === "absent") return "Absent";
    }

    return getPercentage(p) >= THRESHOLD
      ? "Present"
      : "Absent";
  };

  const counts = useMemo(() => ({
    total: participants.length,
    present: participants.filter(
      (p) => getResult(p) === "Present"
    ).length,
    absent: participants.filter(
      (p) => getResult(p) === "Absent"
    ).length,
    pending: participants.filter(
      (p) => getResult(p) === "Pending"
    ).length,
  }), [participants, selectedWorkshop]);

  // Search by name, USN, email or department
  const filtered = participants.filter((p) => {
    const student =
      typeof p.student === "object" && p.student
        ? p.student
        : {};

    const q = search.trim().toLowerCase();

    const matchesSearch =
      (student.name ?? "").toLowerCase().includes(q) ||
      (student.usn ?? "").toLowerCase().includes(q) ||
      (student.email ?? "").toLowerCase().includes(q) ||
      (student.department ?? "").toLowerCase().includes(q);

    return (
      matchesSearch &&
      (
        resultFilter === "all" ||
        getResult(p).toLowerCase() === resultFilter
      )
    );
  });

  const formatTime = (value?: string) =>
    value
      ? new Date(value).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "—";

  const formatDuration = (seconds = 0) => {
    const mins = Math.floor(seconds / 60);
    const hrs = Math.floor(mins / 60);

    return hrs
      ? `${hrs}h ${mins % 60}m`
      : `${mins}m`;
  };

  // Organizer can correct attendance when GPS or server check-in fails.
  // This does not alter verified GPS time; the backend stores an audit record.
  const setManualAttendance = async (
    participant: Participant,
    status: "present" | "absent"
  ) => {
    if (!selectedId || manualSavingId) return;

    const student =
      typeof participant.student === "object" && participant.student
        ? participant.student
        : {};

    const action = status === "present" ? "Present" : "Absent";
    const reason = window.prompt(
      `Mark ${student.name ?? "this student"} as ${action}.\nEnter the reason (required):`
    );

    if (reason === null) return;

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      setError("Please enter a reason with at least 3 characters.");
      return;
    }

    try {
      setManualSavingId(participant._id);
      setError("");

      await api.patch(
        `/registrations/workshop/${selectedId}/${participant._id}/manual-attendance`,
        { status, reason: trimmedReason }
      );

      await loadParticipants();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to update manual attendance. Please try again."
      );
    } finally {
      setManualSavingId("");
    }
  };

  // Export attendance report with USN and manual/GPS attendance source.
  const exportCSV = () => {
    if (!selectedWorkshop) return;

    const rows = [
      [
        "Student",
        "USN",
        "Email",
        "Department",
        "Check In",
        "Check Out",
        "Verified Time (seconds)",
        "Attendance",
        "Result",
        "Attendance Source",
        "Manual Attendance Reason",
        "Manually Marked At",
      ],

      ...filtered.map((p) => {
        const student =
          typeof p.student === "object" && p.student
            ? p.student
            : {};

        return [
          student.name ?? "Unknown",
          student.usn ?? "Not Provided",
          student.email ?? "",
          student.department ?? "",
          p.checkInAt ?? "",
          p.checkOutAt ?? "",
          p.totalVerifiedSeconds ?? 0,
          `${getPercentage(p)}%`,
          getResult(p),
          p.manualAttendance ? "Manual" : "GPS / Automatic",
          p.manualAttendance?.reason ?? "",
          p.manualAttendance?.markedAt ?? "",
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) =>
            `"${String(value).replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;

    link.download = `${selectedWorkshop.title.replace(
      /[^a-z0-9]/gi,
      "_"
    )}_attendance_report.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      label: "Registered Students",
      value: counts.total,
      icon: Users,
      tone: "text-white",
      bg: "bg-slate-500/10",
    },
    {
      label: "Present",
      value: counts.present,
      icon: CheckCircle2,
      tone: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Absent",
      value: counts.absent,
      icon: XCircle,
      tone: "text-rose-400",
      bg: "bg-rose-500/10",
    },
    {
      label: "Pending",
      value: counts.pending,
      icon: Clock3,
      tone: "text-cyan-400",
      bg: "bg-cyan-500/10",
    },
  ];

  return (
    <div className="min-h-screen bg-[#080B12] text-white">

      {/* Header */}
      <header className="border-b border-white/[0.08] bg-[#0B101B]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12">

          <div>
            <button
              onClick={() => navigate("/organizer/dashboard")}
              className="mb-3 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <p className="text-sm font-medium text-slate-400">
              Organizer Portal
            </p>

            <h1 className="mt-1 text-2xl font-bold">
              Attendance Reports
            </h1>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                void loadWorkshops();
                void loadParticipants();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111827] px-4 py-3 text-sm hover:border-cyan-500"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={exportCSV}
              disabled={!selectedWorkshop || filtered.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>

        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8 lg:px-12">

        {/* Workshop selection */}
        <section className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">

          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-400">
              Attendance analytics
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              Workshop performance
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Review verified student presence, final attendance decisions
              and downloadable records.
            </p>
          </div>

          <div className="w-full lg:max-w-md">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select workshop
            </label>

            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              disabled={loadingWorkshops || workshops.length === 0}
              className="w-full rounded-xl border border-slate-700 bg-[#111827] px-4 py-3 text-sm text-white outline-none focus:border-violet-500 disabled:opacity-50"
            >
              {workshops.length === 0 && (
                <option value="">No workshops available</option>
              )}

              {workshops.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.title}
                </option>
              ))}
            </select>
          </div>

        </section>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Selected workshop */}
        {selectedWorkshop && (
          <section className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-500/20 bg-gradient-to-r from-violet-950/50 to-[#101827] p-5">

            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-violet-500/15 p-3 text-violet-300">
                <CalendarDays size={21} />
              </div>

              <div>
                <h3 className="font-semibold">
                  {selectedWorkshop.title}
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  {new Date(selectedWorkshop.date).toLocaleDateString("en-IN")}
                  {" · "}
                  {selectedWorkshop.startTime} – {selectedWorkshop.endTime}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                isFinalized
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-cyan-500/10 text-cyan-300"
              }`}
            >
              {isFinalized
                ? "Attendance finalized"
                : "Attendance in progress"}
            </span>

          </section>
        )}

        {/* Summary cards */}
        <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-800 bg-[#111827] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">
                    {card.label}
                  </p>

                  <span className={`rounded-xl p-2 ${card.bg} ${card.tone}`}>
                    <Icon size={19} />
                  </span>
                </div>

                <p className={`mt-4 text-3xl font-bold ${card.tone}`}>
                  {card.value.toString().padStart(2, "0")}
                </p>
              </div>
            );
          })}
        </section>

        {/* Analytics */}
        <section className="mb-7 grid gap-4 lg:grid-cols-[1.4fr_1fr]">

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <TrendingUp size={17} className="text-cyan-400" />
              Attendance overview
            </div>

            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-slate-400">Present rate</span>

              <span className="font-semibold text-emerald-400">
                {counts.total
                  ? Math.round(counts.present / counts.total * 100)
                  : 0}%
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                style={{
                  width: `${
                    counts.total
                      ? counts.present / counts.total * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            <p className="mt-3 text-xs text-slate-500">
              A student is marked present after at least {THRESHOLD}%
              verified presence. Results remain pending until the workshop
              ends and attendance is finalized.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <ClipboardList size={17} className="text-violet-300" />
              Report details
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Participants listed</span>
                <span>{participants.length}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Attendance threshold</span>
                <span>{THRESHOLD}%</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Report status</span>

                <span className={isFinalized ? "text-emerald-400" : "text-cyan-300"}>
                  {isFinalized ? "Final" : "Provisional"}
                </span>
              </div>
            </div>
          </div>

        </section>

        {/* Attendance table */}
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">

          <div className="flex flex-col gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <h3 className="font-semibold">
                Student attendance records
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Verified time and final eligibility for the selected workshop.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              {/* Search */}
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, USN, email, department"
                  className="w-full rounded-xl border border-slate-700 bg-[#080B12] py-2.5 pl-9 pr-3 text-sm text-center outline-none focus:border-violet-500 sm:w-80"
                />
              </div>

              {/* Filter */}
              <div className="relative">
                <Filter
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <select
                  value={resultFilter}
                  onChange={(e) => setResultFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-[#080B12] py-2.5 pl-9 pr-8 text-sm outline-none focus:border-violet-500"
                >
                  <option value="all">All results</option>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

            </div>
          </div>

          {loadingParticipants ? (
            <div className="p-14 text-center text-sm text-slate-400">
              Loading attendance records…
            </div>
          ) : !selectedWorkshop ? (
            <div className="p-14 text-center">
              <FileSpreadsheet size={34} className="mx-auto text-slate-600" />
              <p className="mt-3 font-semibold">No workshops found</p>
              <p className="mt-1 text-sm text-slate-500">
                Create a workshop before generating attendance reports.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-14 text-center">
              <Users size={34} className="mx-auto text-slate-600" />
              <p className="mt-3 font-semibold">No attendance records</p>
              <p className="mt-1 text-sm text-slate-500">
                {participants.length
                  ? "Try changing your search or result filter."
                  : "Students who register for this workshop will appear here."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[1450px] text-left text-sm">

                <thead className="bg-[#0D1422] text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">USN</th>
                    <th className="px-5 py-4">Department</th>
                    <th className="px-5 py-4">Check in</th>
                    <th className="px-5 py-4">Check out</th>
                    <th className="px-5 py-4">Verified time</th>
                    <th className="px-5 py-4">Attendance</th>
                    <th className="px-5 py-4">Result / Source</th>
                    <th className="px-5 py-4">Manual attendance</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {filtered.map((p) => {
                    const student =
                      typeof p.student === "object" && p.student
                        ? p.student
                        : {};

                    const pct = getPercentage(p);
                    const result = getResult(p);

                    return (
                      <tr
                        key={p._id}
                        className="transition hover:bg-white/[0.025]"
                      >

                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {student.name ?? "Unknown student"}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {student.email ?? "No email"}
                          </p>
                        </td>

                        <td className="px-5 py-4 font-semibold tracking-wide text-violet-300">
                          {student.usn ?? "—"}
                        </td>

                        <td className="px-5 py-4 text-slate-400">
                          {student.department ?? "—"}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {formatTime(p.checkInAt)}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {formatTime(p.checkOutAt)}
                        </td>

                        <td className="px-5 py-4 font-medium text-cyan-300">
                          {formatDuration(p.totalVerifiedSeconds)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-700">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= THRESHOLD
                                    ? "bg-emerald-500"
                                    : "bg-violet-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>

                            <span>{pct}%</span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                              result === "Present"
                                ? "bg-emerald-500/10 text-emerald-400"
                                : result === "Absent"
                                  ? "bg-rose-500/10 text-rose-400"
                                  : "bg-cyan-500/10 text-cyan-300"
                            }`}
                          >
                            {result}
                          </span>

                          <p className="mt-2 text-xs text-slate-500">
                            {p.manualAttendance ? "Manually set by organizer" : "GPS / automatic"}
                          </p>

                          {p.manualAttendance?.reason && (
                            <p className="mt-1 max-w-xs text-xs text-amber-300">
                              Reason: {p.manualAttendance.reason}
                            </p>
                          )}

                          {p.manualAttendance?.markedAt && (
                            <p className="mt-1 text-xs text-slate-500">
                              {formatTime(p.manualAttendance.markedAt)}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void setManualAttendance(p, "present")}
                              disabled={manualSavingId === p._id}
                              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {manualSavingId === p._id ? "Saving…" : "Mark Present"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void setManualAttendance(p, "absent")}
                              disabled={manualSavingId === p._id}
                              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Mark Absent
                            </button>
                          </div>
                          {p.manualAttendance && (
                            <p className="mt-2 text-xs text-amber-300">
                              Manual override active
                            </p>
                          )}

                          {!!p.attendanceHistory?.length && (
                            <details className="mt-3 max-w-sm">
                              <summary className="cursor-pointer text-xs font-medium text-violet-300 hover:text-violet-200">
                                View change history ({p.attendanceHistory.length})
                              </summary>
                              <div className="mt-2 space-y-2">
                                {[...p.attendanceHistory].reverse().map((entry, index) => (
                                  <div
                                    key={`${entry.changedAt ?? "history"}-${index}`}
                                    className="rounded-lg border border-slate-700 bg-[#080B12] p-2 text-xs"
                                  >
                                    <p className="font-medium text-slate-200">
                                      {(entry.from ?? "pending").toUpperCase()} → {entry.to.toUpperCase()}
                                    </p>
                                    <p className="mt-1 text-amber-300">
                                      {entry.reason}
                                    </p>
                                    <p className="mt-1 text-slate-500">
                                      {formatTime(entry.changedAt)}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </details>
                          )}
                        </td>

                      </tr>
                    );
                  })}
                </tbody>

              </table>
            </div>
          )}

        </section>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          GPS attendance is calculated from verified presence. Organizers can
          manually override a student's result when check-in fails; a reason
          and audit record are saved. Manual changes do not modify verified GPS time.
        </p>

      </main>
    </div>
  );
}