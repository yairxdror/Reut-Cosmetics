import { BlockList, isIPv6 } from "node:net";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

// Google's own network (its published ranges without Google Cloud customers'
// addresses): where Firebase Hosting's requests to the server come from.
const GOOGLE_PROXIES = new BlockList();
for (const range of [
  "64.233.160.0/19", "66.102.0.0/20", "66.249.64.0/19", "72.14.192.0/18", "74.125.0.0/16",
  "108.177.0.0/17", "142.250.0.0/15", "172.217.0.0/16", "172.253.0.0/16", "173.194.0.0/16",
  "192.178.0.0/15", "209.85.128.0/17", "216.58.192.0/19", "216.239.32.0/19",
  "2001:4860::/32", "2404:6800::/32", "2607:f8b0::/32", "2800:3f0::/32", "2a00:1450::/32", "2c0f:fb50::/32",
]) {
  const [address, prefix] = range.split("/");
  GOOGLE_PROXIES.addSubnet(address, Number(prefix), isIPv6(address) ? "ipv6" : "ipv4");
}

function isGoogleProxy(address) {
  return GOOGLE_PROXIES.check(address, isIPv6(address) ? "ipv6" : "ipv4");
}

// The visitor's own address. Cloud Run appends the address that connected to
// it to X-Forwarded-For, so the last entry is always true. On the live site
// that is one of Hosting's shared Google proxies, and the entry before it is
// the visitor's, which Hosting itself appended. Anything earlier came with
// the visitor's own request and could be made up. A request sent straight to
// Cloud Run, past Hosting, has the caller itself last: whatever it claims
// before that is ignored. Without the header (local development) req.ip is it.
export function clientAddress(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const entries = typeof forwarded === "string" ? forwarded.split(",").map((entry) => entry.trim()).filter(Boolean) : [];
  const connected = entries.at(-1);
  if (!connected) return req.ip || "";
  return (isGoogleProxy(connected) && entries.at(-2)) || connected;
}

// A rate limit counted per visitor, not per Hosting proxy: many visitors
// share a proxy, and one visitor's requests are spread over many of them.
// ipKeyGenerator groups an IPv6 address with the rest of its /56.
export function limitPerVisitor(options) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(clientAddress(req)),
    ...options,
  });
}

// One count for everyone together, for an attacker who spreads requests over
// many addresses. While it is reached nobody gets through, so set it far
// above what the site really sees.
export function limitEveryone(options) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: () => "everyone",
    ...options,
  });
}
