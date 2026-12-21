import { defineConfig } from "cf/config";

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
/**
 * TODO(@cloudflare): cf migrate: previews: Preview configuration was converted to `ctx.isPreview` handling. Review the generated Preview branch.
 * @see https://developers.cloudflare.com/workers/wrangler/configuration/#previews
 */
throw new Error(
  "Migration incomplete. Resolve every cf migrate TODO in `cloudflare.config.ts`.",
);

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
      /**
       * TODO(@cloudflare): cf migrate: Preview configuration was converted to `ctx.isPreview` handling. Review the generated Preview branch.
       * @see https://developers.cloudflare.com/workers/wrangler/configuration/#previews
       */
    },
  };
});
