// Bounds UI reads only. It does not cancel a database write or transaction.
export function withTimeout(operation, milliseconds = 15000) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), milliseconds);
  });
  return Promise.race([Promise.resolve().then(operation), timeout]).finally(() =>
    clearTimeout(timer),
  );
}
