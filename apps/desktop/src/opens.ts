// The single window serializes native opens, even across a view teardown.
// Subsequent commands and closes are guarded by the run ID in Rust.
export function serializeOpens() {
  let tail = Promise.resolve()
  return function open<T>(request: () => Promise<T>) {
    const result = tail.then(request)
    tail = result.then(() => {}, () => {})
    return result
  }
}

export const openNative = serializeOpens()
