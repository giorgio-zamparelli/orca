import { gitExecFileAsync } from '../../command-runner/git-exec-file'
import {
  getErrorCode,
  gitExecOptions,
  type GitWorktreeExecOptions
} from '../worktree-operation-options'

/** `false` leaves new-branch creates to an external warm pool behind ordinary `git worktree add`. */
export async function isWorktreePreparationEnabled(
  repoPath: string,
  options: GitWorktreeExecOptions = {}
): Promise<boolean> {
  try {
    const { stdout } = await gitExecFileAsync(
      ['config', '--bool', '--get', 'orca.worktreeCreatePreparation'],
      { ...gitExecOptions(repoPath, options), timeout: options.timeout ?? 1_000 }
    )
    return stdout.trim() === 'true'
  } catch (error) {
    if (options.signal?.aborted) {
      throw error
    }
    // Unset keeps the default; an unreadable policy skips this optional speculation.
    return getErrorCode(error) === '1'
  }
}
