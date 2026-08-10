export function createRunIdentity() {
  let current = 0;

  return {
    begin() {
      current += 1;
      return current;
    },
    isCurrent(identity: number) {
      return identity === current;
    },
  };
}
