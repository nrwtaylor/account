module.exports = {
  apps: [
    {
      name: "account",
      cwd: "/home/nick/codebase/account",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3063 -H 127.0.0.1",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
