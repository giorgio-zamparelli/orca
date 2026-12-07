import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from '@orca/process-host'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  computeWorkspaceRootAsync,
  getWorktreePathSettings
} from '../../../ipc/worktrees/paths/worktree-logic'
import { listPreparations, startPreparation } from './worktree-create-preparation-pool'
import {
  _resetWorktreeCreatePreparationsForTests,
  consumePreparedWorktreeCreate,
  prepareWorktreeCreateForRepo
} from './worktree-create-preparation'

let root: string
let repo: Repo

async function git(cwd: string, ...args: string[]): Promise<void> {
  const result = await runProcess({ program: 'git', args, cwd })
  expect(result.code, result.stderr).toBe(0)
}

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'orca-preparation-opt-out-')))
  const repoPath = join(root, 'repo')
  await git(root, 'init', '--quiet', repoPath)
  await git(repoPath, 'symbolic-ref', 'HEAD', 'refs/heads/main')
  await git(repoPath, 'config', 'core.autocrlf', 'false')
  await git(repoPath, 'config', 'user.email', 'test@example.com')
  await git(repoPath, 'config', 'user.name', 'Test User')
  await writeFile(join(repoPath, 'version.txt'), 'contents\n')
  await git(repoPath, 'add', 'version.txt')
  await git(repoPath, 'commit', '--quiet', '-m', 'initial')
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: preparation reads only the repo's id and path.
  repo = { id: 'repo-1', path: repoPath } as Repo
})

afterEach(async () => {
  await _resetWorktreeCreatePreparationsForTests()
  await rm(root, { recursive: true, force: true })
})

it('arms nothing for a repository that opts out and never claims a checkout armed before it', async () => {
  const settings = { workspaceDir: join(root, 'workspaces'), nestWorkspaces: false }
  const store = {
    getSettings: () => settings,
    getRepos: () => [repo],
    getRepo: (id: string) => (id === repo.id ? repo : undefined)
  }
  const workspaceRoot = await computeWorkspaceRootAsync(
    repo.path,
    getWorktreePathSettings(repo, settings, undefined)
  )
  await git(repo.path, 'config', 'orca.worktreeCreatePreparation', 'false')

  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: preparation reads settings, repos and one repo.
  await prepareWorktreeCreateForRepo(store as never, repo, 'main')
  expect(listPreparations()).toHaveLength(0)

  // Armed while preparation was still enabled.
  await startPreparation({
    repoPath: repo.path,
    workspaceRoot,
    baseBranch: 'main',
    canonicalBase: 'refs/heads/main',
    options: {}
  })
  const attempt = await consumePreparedWorktreeCreate({
    repoPath: repo.path,
    workspaceRoot,
    worktreePath: join(workspaceRoot, 'feature'),
    branch: 'feature',
    baseBranch: 'main'
  })
  expect(attempt).toEqual({ status: 'miss', reason: 'disabled' })
  expect(listPreparations()).toHaveLength(1)
})
