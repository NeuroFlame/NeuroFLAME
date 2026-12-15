import { promises as fs } from 'fs'
import path from 'path'

export interface RunResultsFolderIds {
  consortiumId: string
  runId: string
  participantId: string
}

// Consortium, run and participant IDs are MongoDB ObjectIds. The renderer supplies
// them, so accept nothing else before joining them into a local path. This matches
// the edge client's run-results routes.
const RUN_PATH_SEGMENT = /^[a-f0-9]{24}$/i

const isRunPathSegment = (value: unknown): value is string =>
  typeof value === 'string' && RUN_PATH_SEGMENT.test(value)

const isWithin = (base: string, candidate: string): boolean =>
  candidate === base || candidate.startsWith(`${base}${path.sep}`)

const realDirectoryWithin = async (realBase: string, candidate: string) => {
  try {
    const real = await fs.realpath(candidate)
    if (!isWithin(realBase, real)) return undefined
    return (await fs.stat(real)).isDirectory() ? real : undefined
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}

/**
 * Resolves this participant's results directory for a run, using the same layout
 * as the edge client: <base>/<consortium>/<run>/<participant>/results, falling back
 * to <base>/<consortium>/<run>/results. Returns undefined for invalid IDs, a missing
 * directory, or a symlink that leaves the base directory.
 */
export async function resolveRunResultsFolder(
  baseDirectory: string,
  ids: unknown,
): Promise<string | undefined> {
  if (!ids || typeof ids !== 'object') return undefined
  const { consortiumId, runId, participantId } = ids as Partial<RunResultsFolderIds>
  if (!isRunPathSegment(consortiumId) || !isRunPathSegment(runId) ||
    !isRunPathSegment(participantId)) {
    return undefined
  }

  let realBase: string
  try {
    realBase = await fs.realpath(baseDirectory)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }

  const participantResults = path.join(baseDirectory, consortiumId, runId, participantId, 'results')
  // Like the edge client, fall back only when the participant directory is absent,
  // so an unsafe participant path is refused rather than replaced.
  const participantExists = await fs.lstat(participantResults).then(() => true, (error) => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  })
  return realDirectoryWithin(
    realBase,
    participantExists
      ? participantResults
      : path.join(baseDirectory, consortiumId, runId, 'results'),
  )
}
