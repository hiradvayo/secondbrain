/** Types only: our small client in src/lib/api.ts does the requests. */
const config = {
  input: "../backend/openapi.json",
  output: "src/lib/api-types",
  plugins: ["@hey-api/typescript"],
};

export default config;
