export const joinClasses = (...names: ReadonlyArray<string | false | null | undefined>): string =>
  names.filter((name): name is string => typeof name === 'string' && name !== '').join(' ');
