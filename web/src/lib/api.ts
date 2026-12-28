export const nowIST = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 16);
export const json = (o: unknown, status = 200) => Response.json(o, { status });
