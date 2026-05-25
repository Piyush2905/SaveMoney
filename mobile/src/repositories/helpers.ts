export const toDbBoolean = (value: boolean) => (value ? 1 : 0);
export const fromDbBoolean = (value: number) => value === 1;

