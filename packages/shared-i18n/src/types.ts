import type { en } from './en';

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };

/** Every language must provide exactly the keys of the English resource. */
export type Translation = Widen<typeof en>;
