export default {
  devIndicators: false,
  serverExternalPackages: ["sharp", "gltf-validator"],
  experimental: {
    cpus: 3,
    serverActions: { bodySizeLimit: "48mb" },
    proxyClientMaxBodySize: "48mb",
  },
};
