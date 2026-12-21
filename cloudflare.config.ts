import { defineConfig } from "cf/config";

export default defineConfig((ctx) => {
  if (ctx.isPreview) {
    return {
      worker: {
        name: "vantmag-react",
        compatibilityDate: "2026-08-10",
        entrypoint: "./workers/app.ts",
        observability: {
          enabled: true,
          headSamplingRate: 1,
          redactQueryString: false,
          logs: {
            enabled: true,
            headSamplingRate: 1,
            invocationLogs: true,
            persist: true,
          },
          traces: {
            enabled: false,
            headSamplingRate: 1,
            persist: true,
          },
          issueDetection: {
            enabled: true,
          },
        },
      },
    };
  }
  return {
    worker: {
      name: "vantmag-react",
      compatibilityDate: "2026-08-10",
      entrypoint: "./workers/app.ts",
      observability: {
        enabled: true,
        headSamplingRate: 1,
        redactQueryString: false,
        logs: {
          enabled: true,
          headSamplingRate: 1,
          invocationLogs: true,
          persist: true,
        },
        traces: {
          enabled: false,
          headSamplingRate: 1,
          persist: true,
        },
        issueDetection: {
          enabled: true,
        },
      },
    },
  };
});
