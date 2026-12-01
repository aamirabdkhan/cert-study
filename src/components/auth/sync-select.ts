export function chooseBackend<T>({
  client, userId, localBackend, remoteBackend,
}: { client: unknown; userId: string | null | undefined; localBackend: T; remoteBackend: T }): T {
  return client && userId ? remoteBackend : localBackend;
}
