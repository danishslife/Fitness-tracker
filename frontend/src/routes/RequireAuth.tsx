import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken } from "../api/authToken";

export function RequireAuth() {
  const location = useLocation();
  if (getToken() === null) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
