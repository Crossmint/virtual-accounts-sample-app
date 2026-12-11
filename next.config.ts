import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next 16 blocks cross-origin dev requests, this allows ngrok tunnels
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok.app", "*.ngrok.io"],
  logging: {
    // dev logs each server action with its arguments, which include the
    // user's session token (JWT)
    serverFunctions: false,
  },
};

export default nextConfig;
