import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import {
  User,
  Mail,
  Phone,
  GraduationCap,
  Building2,
  Camera,
  Save,
  Lock,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  IdCard,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} from "../../services/authService";

import type {
  UserProfile,
  UpdateProfileData,
} from "../../services/authService";

type Gender = "male" | "female" | "other" | "prefer-not-to-say";

interface ProfileForm {
  name: string;
  usn: string;
  phone: string;
  dateOfBirth: string;
  gender: Gender | "";
  department: string;
  studentId: string;
  college: string;
  semester: string;
  academicYear: string;
  profilePicture: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const initialForm: ProfileForm = {
  name: "",
  usn: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  department: "",
  studentId: "",
  college: "",
  semester: "",
  academicYear: "",
  profilePicture: "",
};

const MyProfile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>(initialForm);

  const [password, setPassword] = useState<PasswordForm>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isStudent =
    profile?.role === "student" ||
    profile?.roles?.includes("student") ||
    false;

  useEffect(() => {
    loadProfile();
  }, []);

  // LOAD PROFILE
  const loadProfile = async () => {
    try {
      setLoading(true);

      const user = await getMyProfile();

      setProfile(user);

      setForm({
        name: user.name || "",
        usn: user.usn || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth
          ? new Date(user.dateOfBirth).toISOString().split("T")[0]
          : "",
        gender: user.gender || "",
        department: user.department || "",
        studentId: user.studentId || "",
        college: user.college || "",
        semester: user.semester?.toString() || "",
        academicYear: user.academicYear || "",
        profilePicture: user.profilePicture || "",
      });
    } catch (err) {
      console.error("Profile loading failed:", err);
      setError("Unable to load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // HANDLE PROFILE INPUTS
  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "usn" ? value.toUpperCase() : value,
    }));

    setMessage("");
    setError("");
  };

  // SAVE PROFILE
  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    if (isStudent && !form.usn.trim()) {
      setError("University Seat Number (USN) is required.");
      setSaving(false);
      return;
    }

    try {
      const updateData: UpdateProfileData = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender || undefined,
        department: form.department.trim(),
        studentId: form.studentId.trim(),
        college: form.college.trim(),
        semester: form.semester
          ? Number(form.semester)
          : undefined,
        academicYear: form.academicYear.trim(),
        profilePicture: form.profilePicture.trim(),
        ...(isStudent && {
          usn: form.usn.trim().toUpperCase(),
        }),
      };

      await updateMyProfile(updateData);

      await loadProfile();

      setMessage("Profile updated successfully!");
    } catch (err) {
      console.error("Profile update failed:", err);
      setError(
        "Failed to update profile. Your USN may already be registered."
      );
    } finally {
      setSaving(false);
    }
  };

  // HANDLE PASSWORD INPUTS
  const handlePasswordInput = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    setPassword((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
    setError("");
  };

  // CHANGE PASSWORD
  const handlePasswordChange = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (password.newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (password.newPassword !== password.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      await changeMyPassword(
        password.currentPassword,
        password.newPassword
      );

      setPassword({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setMessage("Password changed successfully!");
    } catch (err) {
      console.error("Password change failed:", err);
      setError("Password change failed. Check your current password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#17152b] px-4 py-3 text-white outline-none transition focus:border-violet-500";

  const labelClass = "mb-2 block text-sm text-gray-400";

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0c0b18] text-white">
        <Loader2
          size={35}
          className="animate-spin text-violet-400"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0b18] px-5 py-8 text-white md:px-10">

      {/* HEADER */}
      <div className="mx-auto mb-8 max-w-6xl">
        <button
          onClick={() => navigate("/student/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold">
          My <span className="text-violet-400">Profile</span>
        </h1>

        <p className="mt-2 text-gray-400">
          Manage your personal and academic information.
        </p>
      </div>

      <div className="mx-auto grid max-w-6xl gap-7 lg:grid-cols-[300px_1fr]">

        {/* PROFILE CARD */}
        <div className="h-fit rounded-2xl border border-white/10 bg-[#141326] p-7 text-center">

          <div className="relative mx-auto mb-5 h-28 w-28">
            {form.profilePicture ? (
              <img
                src={form.profilePicture}
                alt="Profile"
                className="h-full w-full rounded-full border-4 border-violet-500/40 object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
                <User size={45} />
              </div>
            )}
          </div>

          <h2 className="text-xl font-semibold">
            {profile?.name || "Student"}
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            {profile?.email}
          </p>

          <span className="mt-4 inline-block rounded-full bg-violet-500/15 px-4 py-1 text-xs font-medium text-violet-300">
            {profile?.role || "Student"}
          </span>

          {isStudent && (
            <div className="mt-4 rounded-xl border border-violet-500/20 bg-violet-500/10 p-3">
              <p className="text-xs text-gray-400">University Seat Number</p>
              <p className="mt-1 font-semibold text-violet-300">
                {form.usn || "USN not added"}
              </p>
            </div>
          )}

          <div className="mt-7 border-t border-white/10 pt-5 text-left">

            <div className="mb-4 flex items-center gap-3 text-sm text-gray-400">
              <GraduationCap
                size={18}
                className="text-violet-400"
              />
              {form.department || "Department not added"}
            </div>

            <div className="flex items-center gap-3 text-sm text-gray-400">
              <Building2
                size={18}
                className="text-violet-400"
              />
              {form.college || "College not added"}
            </div>

          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="space-y-7">

          {/* PERSONAL INFORMATION */}
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-white/10 bg-[#141326] p-6 md:p-8"
          >

            <div className="mb-7">
              <h2 className="text-xl font-semibold">
                Personal Information
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Update your personal and academic details.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {/* NAME */}
              <div>
                <label className={labelClass}>
                  Full Name
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              {/* EMAIL */}
              <div>
                <label className={labelClass}>
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    className="absolute left-4 top-3.5 text-gray-500"
                    size={18}
                  />

                  <input
                    value={profile?.email || ""}
                    disabled
                    className={`${inputClass} cursor-not-allowed pl-11 opacity-60`}
                  />
                </div>
              </div>

              {/* USN */}
              {isStudent && (
                <div>
                  <label className={labelClass}>
                    University Seat Number (USN) *
                  </label>

                  <div className="relative">
                    <IdCard
                      className="absolute left-4 top-3.5 text-gray-500"
                      size={18}
                    />

                    <input
                      name="usn"
                      type="text"
                      value={form.usn}
                      onChange={handleChange}
                      placeholder="Enter your USN"
                      className={`${inputClass} pl-11 uppercase`}
                      style={{ textTransform: "uppercase" }}
                      autoCapitalize="characters"
                      autoComplete="off"
                      required
                    />
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    Your USN will appear in organizer attendance reports.
                  </p>
                </div>
              )}

              {/* PHONE */}
              <div>
                <label className={labelClass}>
                  Phone Number
                </label>

                <div className="relative">
                  <Phone
                    className="absolute left-4 top-3.5 text-gray-500"
                    size={18}
                  />

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

              {/* DOB */}
              <div>
                <label className={labelClass}>
                  Date of Birth
                </label>

                <input
                  type="date"
                  name="dateOfBirth"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              {/* GENDER */}
              <div>
                <label className={labelClass}>
                  Gender
                </label>

                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">
                    Prefer not to say
                  </option>
                </select>
              </div>

              {/* STUDENT ID */}
              <div>
                <label className={labelClass}>
                  Student ID
                </label>

                <input
                  name="studentId"
                  value={form.studentId}
                  onChange={handleChange}
                  placeholder="Enter student ID"
                  className={inputClass}
                />
              </div>

              {/* DEPARTMENT */}
              <div>
                <label className={labelClass}>
                  Department
                </label>

                <input
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Computer Science"
                  className={inputClass}
                />
              </div>

              {/* COLLEGE */}
              <div>
                <label className={labelClass}>
                  College
                </label>

                <input
                  name="college"
                  value={form.college}
                  onChange={handleChange}
                  placeholder="College name"
                  className={inputClass}
                />
              </div>

              {/* SEMESTER */}
              <div>
                <label className={labelClass}>
                  Semester
                </label>

                <select
                  name="semester"
                  value={form.semester}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select semester</option>

                  {Array.from({ length: 12 }, (_, index) => (
                    <option
                      key={index + 1}
                      value={index + 1}
                    >
                      Semester {index + 1}
                    </option>
                  ))}
                </select>
              </div>

              {/* ACADEMIC YEAR */}
              <div>
                <label className={labelClass}>
                  Academic Year
                </label>

                <input
                  name="academicYear"
                  value={form.academicYear}
                  onChange={handleChange}
                  placeholder="2026-2027"
                  className={inputClass}
                />
              </div>

              {/* PROFILE PICTURE */}
              <div className="md:col-span-2">
                <label className={labelClass}>
                  Profile Picture URL
                </label>

                <div className="relative">
                  <Camera
                    className="absolute left-4 top-3.5 text-gray-500"
                    size={18}
                  />

                  <input
                    name="profilePicture"
                    value={form.profilePicture}
                    onChange={handleChange}
                    placeholder="Paste image URL"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-7 flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-medium transition hover:bg-violet-500 disabled:opacity-50"
            >
              {saving ? (
                <Loader2
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Save size={18} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>

          </form>

          {/* CHANGE PASSWORD */}
          <form
            onSubmit={handlePasswordChange}
            className="rounded-2xl border border-white/10 bg-[#141326] p-6 md:p-8"
          >

            <div className="mb-6 flex items-center gap-3">

              <div className="rounded-xl bg-violet-500/15 p-3 text-violet-400">
                <Lock size={21} />
              </div>

              <div>
                <h2 className="text-xl font-semibold">
                  Change Password
                </h2>

                <p className="text-sm text-gray-400">
                  Keep your account secure.
                </p>
              </div>

            </div>

            <div className="space-y-4">

              <input
                type="password"
                name="currentPassword"
                placeholder="Current password"
                value={password.currentPassword}
                onChange={handlePasswordInput}
                className={inputClass}
                required
              />

              <input
                type="password"
                name="newPassword"
                placeholder="New password"
                value={password.newPassword}
                onChange={handlePasswordInput}
                className={inputClass}
                minLength={8}
                required
              />

              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm new password"
                value={password.confirmPassword}
                onChange={handlePasswordInput}
                className={inputClass}
                minLength={8}
                required
              />

            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="mt-6 flex items-center gap-2 rounded-xl border border-violet-500/40 px-6 py-3 text-violet-300 transition hover:bg-violet-500/10 disabled:opacity-50"
            >
              {changingPassword ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Lock size={17} />
              )}

              {changingPassword
                ? "Updating..."
                : "Update Password"}
            </button>

          </form>

          {/* SUCCESS MESSAGE */}
          {message && (
            <div className="flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
              <CheckCircle2 size={19} />
              {message}
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default MyProfile;