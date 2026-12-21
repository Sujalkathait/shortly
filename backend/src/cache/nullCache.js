/** Null-Object cache adapter used when Redis is unconfigured. */
export function createNullCache() {
  return {
    kind: 'off',
    async get() { return null },
    async set() {},
    async del() {},
    async ping() { return false },
  }
}
