import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
  Navigation,
  Save,
  ShieldCheck,
  Users,
} from "lucide-react";
import api from "../../services/api";

type WorkshopForm = {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  latitude: string;
  longitude: string;
  radius: string;
  capacity: string;
};

const initialForm: WorkshopForm = {
  title: "",
  description: "",
  date: "",
  startTime: "",
  endTime: "",
  venue: "",
  latitude: "",
  longitude: "",
  radius: "100",
  capacity: "100",
};

const inputClass =
  "mt-3 h-14 w-full rounded-xl border border-slate-700 bg-[#0B1220] px-4 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20";

const labelClass = "block text-sm font-medium text-slate-300";

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-5 border-b border-white/[0.07] px-7 py-6 sm:px-10 sm:py-7 lg:px-12">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
        {icon}
      </div>
      <div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>
    </div>
  );
}

export default function CreateWorkshop() {
  const navigate = useNavigate();
  const [form, setForm] = useState<WorkshopForm>(initialForm);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const update = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((current) => ({
          ...current,
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        }));
        setLocating(false);
      },
      () => {
        setError(
          "Location access was denied or unavailable. Please enter coordinates manually."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    if (form.endTime <= form.startTime) {
      setError("End time must be later than start time.");
      setLoading(false);
      return;
    }

    try {
      await api.post("/workshops", {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radius: Number(form.radius),
        capacity: Number(form.capacity),
      });

      setSuccess("Workshop created successfully. Redirecting to dashboard...");
      window.setTimeout(() => navigate("/organizer/dashboard"), 1200);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || "Unable to create the workshop. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080B12] text-white">
      {/* Top navigation: no dashboard sidebar on this page */}
      <header className="border-b border-white/[0.08] bg-[#0B101B]">
        <div className="mx-auto flex min-h-[76px] w-full max-w-[1720px] items-center justify-between gap-4 px-6 sm:px-10 xl:px-14 2xl:px-16">
          <button
            type="button"
            onClick={() => navigate("/organizer/dashboard")}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-violet-400/50 hover:bg-white/[0.04] hover:text-white"
          >
            <ArrowLeft size={17} />
            <span className="hidden sm:inline">Back to Dashboard</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 shadow-lg shadow-violet-900/30">
              <Navigation size={20} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">
                Geo<span className="text-cyan-400">Attend</span>
              </p>
              <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-500">
                ORGANIZER PORTAL
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-xs font-medium text-emerald-300">
            <ShieldCheck size={15} />
            <span className="hidden sm:inline">Secure attendance</span>
            <span className="sm:hidden">Secure</span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1720px] px-6 pb-16 pt-10 sm:px-10 sm:pt-14 xl:px-14 2xl:px-16">
        {/* Page introduction */}
        <div className="mb-10 lg:mb-12">
          <p className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-cyan-400">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            WORKSHOP MANAGEMENT
          </p>
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Create a Workshop
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
                Add your event information, select the venue, and configure the
                GPS boundary used to verify student attendance.
              </p>
            </div>
            <div className="hidden items-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/[0.08] px-4 py-3 md:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                <ShieldCheck size={21} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">GeoAttend Secure</p>
                <p className="mt-1 text-xs text-slate-400">
                  GPS geofence verification
                </p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-10 lg:space-y-12">
          {/* Card 1: Workshop details — full width */}
          <section className="overflow-hidden rounded-2xl border border-slate-700/70 bg-[#111827] shadow-xl shadow-black/10">
            <SectionHeader
              icon={<GraduationCap size={23} />}
              title="Workshop Details"
              description="Provide the essential information about your event."
            />

            <div className="space-y-9 p-7 sm:p-10 lg:p-12">
              <div>
                <label className={labelClass} htmlFor="title">
                  Workshop Title <span className="text-violet-400">*</span>
                </label>
                <input
                  id="title"
                  className={inputClass}
                  name="title"
                  value={form.title}
                  onChange={update}
                  required
                  maxLength={120}
                  placeholder="e.g. AI & Machine Learning Workshop"
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="description">
                  Description <span className="text-violet-400">*</span>
                </label>
                <textarea
                  id="description"
                  className="mt-2 min-h-[190px] w-full resize-y rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm leading-6 text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  name="description"
                  value={form.description}
                  onChange={update}
                  required
                  rows={5}
                  placeholder="Describe the workshop, topics covered, speakers, and what students will learn..."
                />
                <p className="mt-2 text-xs text-slate-500">
                  Give students a clear idea of what to expect.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-7 lg:grid-cols-2 xl:gap-9">
                <div>
                  <label className={labelClass} htmlFor="date">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays size={15} className="text-cyan-400" />
                      Workshop Date <span className="text-violet-400">*</span>
                    </span>
                  </label>
                  <input
                    id="date"
                    className={inputClass}
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={update}
                    min={new Date().toISOString().split("T")[0]}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="venue">
                    <span className="inline-flex items-center gap-2">
                      <MapPin size={15} className="text-cyan-400" />
                      Venue <span className="text-violet-400">*</span>
                    </span>
                  </label>
                  <input
                    id="venue"
                    className={inputClass}
                    name="venue"
                    value={form.venue}
                    onChange={update}
                    required
                    placeholder="Seminar Hall, Block A"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="startTime">
                    <span className="inline-flex items-center gap-2">
                      <Clock3 size={15} className="text-cyan-400" />
                      Start Time <span className="text-violet-400">*</span>
                    </span>
                  </label>
                  <input
                    id="startTime"
                    className={inputClass}
                    type="time"
                    name="startTime"
                    value={form.startTime}
                    onChange={update}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="endTime">
                    <span className="inline-flex items-center gap-2">
                      <Clock3 size={15} className="text-cyan-400" />
                      End Time <span className="text-violet-400">*</span>
                    </span>
                  </label>
                  <input
                    id="endTime"
                    className={inputClass}
                    type="time"
                    name="endTime"
                    value={form.endTime}
                    onChange={update}
                    required
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Geofence — stacked below the details card */}
          <section className="overflow-hidden rounded-2xl border border-slate-700/70 bg-[#111827] shadow-xl shadow-black/10">
            <SectionHeader
              icon={<ShieldCheck size={23} />}
              title="Geofence Configuration"
              description="Set the geographical boundary students must enter to check in."
            />

            <div className="space-y-9 p-7 sm:p-10 lg:p-12">
              <div className="rounded-2xl border border-violet-400/20 bg-gradient-to-r from-violet-500/[0.10] to-cyan-500/[0.07] p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
                <div className="mb-5 flex items-center gap-4 sm:mb-0">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-white">Workshop Location</p>
                    <p className="mt-1 text-sm text-slate-400">
                      Detect your coordinates automatically.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={getLocation}
                  disabled={locating}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:min-w-[240px]"
                >
                  <Navigation size={17} />
                  {locating ? "Detecting location..." : "Use My Current Location"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-7 lg:grid-cols-2 xl:gap-9">
                <div>
                  <label className={labelClass} htmlFor="latitude">
                    Latitude <span className="text-violet-400">*</span>
                  </label>
                  <input
                    id="latitude"
                    className={inputClass}
                    type="number"
                    step="any"
                    name="latitude"
                    value={form.latitude}
                    onChange={update}
                    required
                    placeholder="12.971600"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="longitude">
                    Longitude <span className="text-violet-400">*</span>
                  </label>
                  <input
                    id="longitude"
                    className={inputClass}
                    type="number"
                    step="any"
                    name="longitude"
                    value={form.longitude}
                    onChange={update}
                    required
                    placeholder="77.594600"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="radius">
                    <span className="inline-flex items-center gap-2">
                      <MapPin size={15} className="text-cyan-400" />
                      Geofence Radius
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      id="radius"
                      className={`${inputClass} pr-20`}
                      type="number"
                      min="10"
                      max="5000"
                      name="radius"
                      value={form.radius}
                      onChange={update}
                      required
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                      Metres
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Students must be within this distance to check in.
                  </p>
                </div>
                <div>
                  <label className={labelClass} htmlFor="capacity">
                    <span className="inline-flex items-center gap-2">
                      <Users size={15} className="text-cyan-400" />
                      Maximum Participants
                    </span>
                  </label>
                  <input
                    id="capacity"
                    className={inputClass}
                    type="number"
                    min="1"
                    max="10000"
                    name="capacity"
                    value={form.capacity}
                    onChange={update}
                    required
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Maximum number of students allowed to register.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4">
                <ShieldCheck
                  size={19}
                  className="mt-0.5 shrink-0 text-emerald-400"
                />
                <p className="text-sm leading-6 text-slate-400">
                  Your workshop coordinates define the geographical boundary
                  used for location-based attendance verification.
                </p>
              </div>
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-5 py-4 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-5 py-4 text-sm text-emerald-300"
            >
              {success}
            </div>
          )}

          {/* Actions remain below both cards, never overlay the form */}
          <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">
              <span className="text-violet-400">*</span> Required fields. Review
              all workshop details before publishing.
            </p>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate("/organizer/dashboard")}
                className="h-12 rounded-xl border border-slate-700 px-7 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-white/[0.04] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-8 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={17} />
                {loading ? "Creating Workshop..." : "Create Workshop"}
              </button>
            </div>
          </div>
        </form>

        <footer className="mt-16 border-t border-white/[0.06] pt-8 text-center text-xs text-slate-600">
          GeoAttend · Location-Based Workshop Attendance Management
        </footer>
      </main>
    </div>
  );
}
