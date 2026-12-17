type UpsertTarget<K, V> = {
  has(key: K): boolean;
  get(key: K): V | undefined;
  set(key: K, value: V): unknown;
};

type UpsertPrototype = UpsertTarget<unknown, unknown> & {
  getOrInsert?: (key: unknown, defaultValue: unknown) => unknown;
  getOrInsertComputed?: (
    key: unknown,
    callbackfn: (key: unknown) => unknown,
  ) => unknown;
};

function patchUpsertMethods(proto: UpsertPrototype | undefined): void {
  if (!proto) return;

  if (typeof proto.getOrInsert !== "function") {
    Object.defineProperty(proto, "getOrInsert", {
      configurable: true,
      writable: true,
      enumerable: false,
      value: function getOrInsert(
        this: UpsertTarget<unknown, unknown>,
        key: unknown,
        defaultValue: unknown,
      ) {
        if (this.has(key)) {
          return this.get(key);
        }
        this.set(key, defaultValue);
        return defaultValue;
      },
    });
  }

  if (typeof proto.getOrInsertComputed !== "function") {
    Object.defineProperty(proto, "getOrInsertComputed", {
      configurable: true,
      writable: true,
      enumerable: false,
      value: function getOrInsertComputed(
        this: UpsertTarget<unknown, unknown>,
        key: unknown,
        callbackfn: (key: unknown) => unknown,
      ) {
        if (typeof callbackfn !== "function") {
          throw new TypeError("callbackfn must be a function");
        }
        if (this.has(key)) {
          return this.get(key);
        }
        const value = callbackfn(key);
        this.set(key, value);
        return value;
      },
    });
  }
}

/**
 * Installs TC39 Map/WeakMap upsert polyfills (`getOrInsert` and
 * `getOrInsertComputed`) when running in browsers that lack native support.
 * Required by newer `pdfjs-dist` releases on both the main thread and worker.
 */
export function installMapUpsertPolyfills(): void {
  if (typeof Map !== "undefined") {
    patchUpsertMethods(Map.prototype as unknown as UpsertPrototype);
  }
  if (typeof WeakMap !== "undefined") {
    patchUpsertMethods(WeakMap.prototype as unknown as UpsertPrototype);
  }
}

// Execute immediately on module load so static import order guarantees
// Map/WeakMap polyfills are present before pdfjs-dist evaluates.
installMapUpsertPolyfills();
