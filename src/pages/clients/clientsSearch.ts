let lastQuery = "";

export function rememberClientsQuery(query: string): void {
  lastQuery = query;
}

export function forgetClientsQuery(): void {
  lastQuery = "";
}

export function clientsListPath(): string {
  return lastQuery ? `/clients?${new URLSearchParams({ q: lastQuery }).toString()}` : "/clients";
}
