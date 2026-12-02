import {defineConfig} from 'vitest/config';
export default defineConfig({test:{include:['evals/**/EVAL.ts'],testTimeout:15000}});
