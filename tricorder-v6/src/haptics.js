/* Haptics are declared with the app's haptic tools in src/haptics.js. */
export const HAPTICS = {};

export function haptic(name) {
  /* iOS browsers expose no web haptics; this is a no-op until the app's
     haptic tools write HAPTICS entries. */
  return name;
}
