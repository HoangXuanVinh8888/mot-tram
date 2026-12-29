import { defineConfig } from '@playwright/test'
import base from './playwright.config'

/** Runs specs against an already running `npm run dev`, without a build and without removing test accounts. */
export default defineConfig({ ...base, webServer: undefined, globalTeardown: undefined, workers: 2, use: { ...base.use, baseURL: 'http://localhost:3000' } })
