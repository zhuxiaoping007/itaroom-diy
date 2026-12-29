// Bound retained CPU canvases and WebGL allocations when users keep recoloring.
// Three re-uploads a disposed texture if an active material still references it.
export class TextureCache<T> extends Map<string, T> {
  constructor(
    private limit: number,
    private release: (value: T) => void,
  ) {
    super();
  }
  get(key: string) {
    const value = super.get(key);
    if (value !== undefined) {
      super.delete(key);
      super.set(key, value);
    }
    return value;
  }
  set(key: string, value: T) {
    super.set(key, value);
    if (this.size > this.limit) {
      const [first, old] = this.entries().next().value!;
      this.delete(first);
      this.release(old);
    }
    return this;
  }
}
