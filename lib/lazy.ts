/**
 * Defers creating a server resource until it is first used, so importing a
 * module (for example while `next build` collects page data) never needs
 * runtime secrets such as DATABASE_URL.
 */
export function lazy<T extends object>(create: () => T): T {
  let instance: T | undefined;
  const get = () => (instance ??= create());
  return new Proxy({} as T, {
    get(_target, property) {
      const target = get();
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
    has(_target, property) {
      return Reflect.has(get(), property);
    },
  });
}
