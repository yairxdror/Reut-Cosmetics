import { bearerToken, readAdminToken } from "../utils/adminSession.js";

export function requireAdmin(req, res, next) {
  // Customers' details and the like: never kept by a browser or a proxy.
  res.set("Cache-Control", "no-store");
  const token = bearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Missing authorization token" });
  }

  const admin = readAdminToken(token);
  if (!admin) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
  req.admin = admin;
  next();
}
