// En español, Intl no separa los millares de cuatro cifras («1134») si no se le pide; TypeScript aún no conoce «always».
const useGrouping = "always" as unknown as boolean;

/** «117.007» */
export const entero = (n: number) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping }).format(n);
/** «19,4» */
export const decimal = (n: number) => new Intl.NumberFormat("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping }).format(n);
