// Deployed behind Nginx at a configurable sub-path (default /account).
const basePath = process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH ?? "/account";

module.exports = {
  basePath: basePath === "/" ? "" : basePath,
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};
