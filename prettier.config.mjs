/** @type {import("prettier").Config} */
export default {
  endOfLine: "auto",
  overrides: [{ files: ".firebaserc", options: { parser: "json" } }],
};
