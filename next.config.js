// Deployed behind Nginx at a configurable sub-path (default /account).
const basePath = process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH ?? "/account";
const common = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const locked = [...common,
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cache-Control", value: "no-store" },
];

module.exports = {
  basePath: basePath === "/" ? "" : basePath,
  reactStrictMode: true,
  transpilePackages: ["account-client"],     // harmless for a normal install; needed if you npm-link the kit
  poweredByHeader: false,
  async headers() {
    return [
      // The bridge may be framed by pages on THIS origin only (apps embed it via account-client).
      { source: "/bridge", headers: [...common,
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Cache-Control", value: "no-store" }] },
      // Everything else (pages the user types credentials into) can never be framed. "/" needs its own entry:
      // the pattern below does not match the root path.
      { source: "/", headers: locked },
      { source: "/((?!bridge$|_next/static|_next/image).+)", headers: locked },
    ];
  },
};
