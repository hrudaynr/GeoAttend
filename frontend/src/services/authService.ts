import api from "./api";

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role: "student" | "organizer";
  department?: string;
  usn?: string;
}

export interface LoginData {
  email: string;
  password: string;
  role: "student" | "organizer";
}

export interface UserProfile {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: "student" | "organizer";
  roles: ("student" | "organizer")[];
  department?: string;

  // Academic information
  usn?: string;
  studentId?: string;
  college?: string;
  semester?: number;
  academicYear?: string;

  // Personal information
  phone?: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other" | "prefer-not-to-say";
  profilePicture?: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: UserProfile;
  requiresUSN?: boolean;
}

export interface UpdateProfileData {
  name?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: UserProfile["gender"];
  department?: string;

  // Academic information
  usn?: string;
  studentId?: string;
  college?: string;
  semester?: number;
  academicYear?: string;

  profilePicture?: string;
}

// REGISTER USER
export const registerUser = async (
  data: RegisterData
): Promise<AuthResponse> => {
  const payload = {
    ...data,
    ...(data.role === "student" && {
      usn: data.usn?.trim().toUpperCase(),
    }),
  };

  const response = await api.post("/auth/register", payload);

  localStorage.setItem("geoattend_token", response.data.token);
  localStorage.setItem(
    "geoattend_user",
    JSON.stringify(response.data.user)
  );

  return response.data;
};

// LOGIN USER
export const loginUser = async (
  data: LoginData
): Promise<AuthResponse> => {
  const response = await api.post("/auth/login", data);

  localStorage.setItem("geoattend_token", response.data.token);
  localStorage.setItem(
    "geoattend_user",
    JSON.stringify(response.data.user)
  );

  return response.data;
};

// GET LOGGED-IN USER PROFILE
export const getMyProfile = async (): Promise<UserProfile> => {
  const response = await api.get("/auth/me");

  const user: UserProfile = response.data.user;

  localStorage.setItem("geoattend_user", JSON.stringify(user));

  return user;
};

// UPDATE USER PROFILE
export const updateMyProfile = async (
  data: UpdateProfileData
): Promise<UserProfile> => {
  const payload = {
    ...data,
    ...(data.usn !== undefined && {
      usn: data.usn.trim().toUpperCase(),
    }),
  };

  const response = await api.put("/auth/profile", payload);

  const user: UserProfile = response.data.user;

  localStorage.setItem("geoattend_user", JSON.stringify(user));

  return user;
};

// CHANGE PASSWORD
export const changeMyPassword = async (
  currentPassword: string,
  newPassword: string
) => {
  const response = await api.put("/auth/change-password", {
    currentPassword,
    newPassword,
  });

  return response.data;
};

// LOGOUT USER
export const logoutUser = () => {
  localStorage.removeItem("geoattend_token");
  localStorage.removeItem("geoattend_user");
};
