// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2024-04-03",
  devtools: { enabled: true },

  srcDir: "app",

  modules: ["@nuxtjs/tailwindcss", "@nuxt/eslint"],

  runtimeConfig: {
    public: {
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || "",
      googleRedirectUri:
        process.env.NUXT_PUBLIC_GOOGLE_REDIRECT_URI ||
        "http://localhost:3000/auth/google/callback",
      yandexClientId: process.env.NUXT_PUBLIC_YANDEX_CLIENT_ID || "",
      yandexRedirectUri:
        process.env.NUXT_PUBLIC_YANDEX_REDIRECT_URI ||
        "http://localhost:3000/auth/yandex/callback",
    },
  },

  components: {
    dirs: [
      {
        path: "~/components",
        pathPrefix: false,
      },
    ],
  },

  css: ["~/assets/styles/main.scss"],

  vite: {
    resolve: {
      preserveSymlinks: false,
    },
    build: {
      modulePreload: false,
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `
            @use "sass:math";
            @use "~/assets/styles/tools" as *;
            @use "~/assets/styles/variables" as *;
          `,
        },
      },
    },
    server: {
      watch: {
        usePolling: true,
      },
      fs: {
        strict: false,
      },
    },
  },

  app: {
    baseURL: "/",
    head: {
      title: "Мобильный календарь",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          name: "description",
          content: "Мобильный календарь с синхронизацией",
        },
      ],
    },
    buildAssetsDir: "/_nuxt/",
  },

  ssr: false, // Для мобильного приложения используем SPA режим
});
