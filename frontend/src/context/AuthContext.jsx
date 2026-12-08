import { createContext, useContext, useState } from "react";

// Key used to save the logged-in user in the browser's localStorage.
const STORAGE_KEY = "medislot_auth";

// Empty state used when nobody is logged in.
const loggedOutState = { user: null, token: null, role: null };

// Read the saved login (if any) so a page refresh keeps the user logged in.
function loadSavedAuth() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : loggedOutState;
  } catch {
    // Corrupted or unavailable storage: start logged out.
    return loggedOutState;
  }
}

const AuthContext = createContext(null);

// Wrap the app with <AuthProvider> so every component can read the login state.
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSavedAuth);

  // Save the user and token after a successful login.
  // user = { name, email, role }, token = JWT from the backend.
  function login(user, token) {
    const newAuth = { user, token, role: user.role };
    setAuth(newAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newAuth));
  }

  // Clear the login from memory and from localStorage.
  function logout() {
    setAuth(loggedOutState);
    localStorage.removeItem(STORAGE_KEY);
  }

  const value = {
    user: auth.user,
    token: auth.token,
    role: auth.role,
    isAuthenticated: Boolean(auth.token),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook: const { user, token, role, login, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
