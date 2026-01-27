// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxtjs/supabase',
    '@pinia/nuxt',
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/content',
    '@vueuse/nuxt'
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    // Server-only keys (not exposed to client)
    googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY,
    supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY,
    // Public keys (exposed to client)
    public: {
      appName: 'GrubBucket',
      appUrl: process.env.APP_URL || 'http://localhost:3000'
    }
  },

  supabase: {
    redirectOptions: {
      login: '/login',
      callback: '/auth/confirm',
      include: ['/groups(/*)?', '/dashboard(/*)?', '/profile(/*)?'],
      exclude: ['/', '/auth/*']
    }
  },

  routeRules: {
    '/': { prerender: true }
  },
  compatibilityDate: '2025-01-15',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})
