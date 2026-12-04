declare const Bun: {
  env: Record<string, string | undefined>;
  password: {
    hash(password: string): Promise<string>;
    verify(password: string, hash: string): Promise<boolean>;
  };
};
